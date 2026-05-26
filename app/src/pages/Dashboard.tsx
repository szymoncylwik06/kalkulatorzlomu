import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { AlertTriangle, Clock, CheckCircle2, Car as CarIcon, Plus } from 'lucide-react'
import { db, type Car, type MaintenanceItem } from '../db'
import { analyzeItem, statusColor, statusBg, statusPriority, type ItemAnalysis } from '../lib/maintenance'

interface Row {
  car: Car
  item: MaintenanceItem
  analysis: ItemAnalysis
}

export default function Dashboard() {
  const cars = useLiveQuery(() => db.cars.toArray(), [])
  const items = useLiveQuery(() => db.items.toArray(), [])

  if (cars === undefined || items === undefined) {
    return <p className="text-[var(--color-text-dim)]">Ładowanie…</p>
  }

  if (cars.length === 0) {
    return (
      <div className="text-center py-16">
        <CarIcon className="w-12 h-12 mx-auto text-[var(--color-text-dim)] mb-3" />
        <h1 className="text-xl font-semibold mb-2">Witaj!</h1>
        <p className="text-[var(--color-text-dim)] mb-5">
          Apka pilnuje za Ciebie wymian, przeglądów i ubezpieczeń. Zacznij od dodania pierwszego auta.
        </p>
        <Link to="/cars" className="inline-flex items-center gap-1.5 bg-[var(--color-accent)] hover:bg-[var(--color-accent)]/90 text-white px-4 py-2 rounded-md text-sm font-medium">
          <Plus className="w-4 h-4" /> Dodaj pierwsze auto
        </Link>
      </div>
    )
  }

  const carMap = new Map(cars.map(c => [c.id!, c]))
  const rows: Row[] = items
    .map(item => {
      const car = carMap.get(item.carId)
      if (!car) return null
      return { car, item, analysis: analyzeItem(item, car) }
    })
    .filter((r): r is Row => r !== null)
    .sort((a, b) => {
      const pa = statusPriority(a.analysis.status)
      const pb = statusPriority(b.analysis.status)
      if (pa !== pb) return pa - pb
      const ka = a.analysis.kmRemaining ?? Infinity
      const kb = b.analysis.kmRemaining ?? Infinity
      return ka - kb
    })

  const overdue = rows.filter(r => r.analysis.status === 'overdue')
  const soon = rows.filter(r => r.analysis.status === 'soon')
  const ok = rows.filter(r => r.analysis.status === 'ok')
  const never = rows.filter(r => r.analysis.status === 'never')

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Pulpit</h1>
        <p className="text-sm text-[var(--color-text-dim)]">Co wymaga uwagi w Twoich pojazdach</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <Stat label="Po terminie" value={overdue.length} color="text-red-400" icon={<AlertTriangle className="w-4 h-4" />} />
        <Stat label="Wkrótce" value={soon.length} color="text-amber-400" icon={<Clock className="w-4 h-4" />} />
        <Stat label="W porządku" value={ok.length} color="text-emerald-400" icon={<CheckCircle2 className="w-4 h-4" />} />
        <Stat label="Pojazdów" value={cars.length} color="text-[var(--color-accent)]" icon={<CarIcon className="w-4 h-4" />} />
      </div>

      {overdue.length > 0 && <Section title="Po terminie" rows={overdue} />}
      {soon.length > 0 && <Section title="Wkrótce do zrobienia" rows={soon} />}
      {never.length > 0 && <Section title="Bez historii" rows={never} muted />}
      {overdue.length === 0 && soon.length === 0 && rows.length > 0 && (
        <div className="border border-emerald-500/30 bg-emerald-500/10 rounded-lg p-4 text-center">
          <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-400 mb-2" />
          <p className="text-emerald-400 font-medium">Wszystko aktualne. Nic nie wymaga teraz uwagi.</p>
        </div>
      )}
      {rows.length === 0 && cars.length > 0 && (
        <div className="border border-dashed border-[var(--color-border)] rounded-lg p-8 text-center text-[var(--color-text-dim)]">
          Masz auta, ale jeszcze żadnych pozycji serwisowych. Wejdź w pojazd i dodaj np. wymianę oleju.
        </div>
      )}
    </div>
  )
}

function Stat({ label, value, color, icon }: { label: string; value: number; color: string; icon: React.ReactNode }) {
  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg p-3">
      <div className={`flex items-center gap-1.5 text-xs ${color}`}>{icon}{label}</div>
      <div className="text-2xl font-semibold mt-1">{value}</div>
    </div>
  )
}

function Section({ title, rows, muted }: { title: string; rows: Row[]; muted?: boolean }) {
  return (
    <div>
      <h2 className={`text-sm uppercase tracking-wider mb-2 ${muted ? 'text-[var(--color-text-dim)]' : ''}`}>{title}</h2>
      <div className="space-y-2">
        {rows.map(r => (
          <Link
            key={r.item.id}
            to={`/cars/${r.car.id}`}
            className={`block border rounded-lg p-3 transition hover:brightness-110 ${statusBg(r.analysis.status)}`}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <div className="font-medium">{r.item.name}</div>
                <div className="text-xs text-[var(--color-text-dim)]">
                  {r.car.make} {r.car.model} • {r.car.currentMileage.toLocaleString('pl')} km
                </div>
              </div>
              <div className={`text-sm ${statusColor(r.analysis.status)}`}>{r.analysis.label}</div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
