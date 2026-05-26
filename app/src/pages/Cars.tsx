import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { Plus, Car as CarIcon, AlertTriangle, Clock } from 'lucide-react'
import { db, type Car } from '../db'
import { analyzeItem, statusBg, worstStatus } from '../lib/maintenance'
import CarFormDialog from '../components/CarFormDialog'

export default function Cars() {
  const [adding, setAdding] = useState(false)
  const cars = useLiveQuery(() => db.cars.orderBy('createdAt').reverse().toArray(), [])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Twoje pojazdy</h1>
        <button
          onClick={() => setAdding(true)}
          className="flex items-center gap-1.5 bg-[var(--color-accent)] hover:bg-[var(--color-accent)]/90 text-white px-3 py-2 rounded-md text-sm font-medium transition"
        >
          <Plus className="w-4 h-4" />
          Dodaj auto
        </button>
      </div>

      {cars === undefined ? (
        <p className="text-[var(--color-text-dim)]">Ładowanie…</p>
      ) : cars.length === 0 ? (
        <EmptyState onAdd={() => setAdding(true)} />
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {cars.map(car => <CarCard key={car.id} car={car} />)}
        </div>
      )}

      {adding && <CarFormDialog onClose={() => setAdding(false)} />}
    </div>
  )
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="border border-dashed border-[var(--color-border)] rounded-lg p-10 text-center">
      <CarIcon className="w-10 h-10 mx-auto text-[var(--color-text-dim)] mb-3" />
      <p className="text-[var(--color-text-dim)] mb-4">Nie masz jeszcze żadnego auta. Zacznij od dodania pierwszego.</p>
      <button
        onClick={onAdd}
        className="inline-flex items-center gap-1.5 bg-[var(--color-accent)] hover:bg-[var(--color-accent)]/90 text-white px-4 py-2 rounded-md text-sm font-medium"
      >
        <Plus className="w-4 h-4" />
        Dodaj pierwsze auto
      </button>
    </div>
  )
}

function CarCard({ car }: { car: Car }) {
  const items = useLiveQuery(() => db.items.where('carId').equals(car.id!).toArray(), [car.id])
  const analyses = (items ?? []).map(it => analyzeItem(it, car))
  const counts = analyses.reduce(
    (acc, a) => { acc[a.status]++; return acc },
    { overdue: 0, soon: 0, ok: 0, never: 0 } as Record<string, number>
  )

  // Najgorszy status w aucie -> tło/ramka kafelka
  const worst = worstStatus(analyses.map(a => a.status))
  const hasItems = (items?.length ?? 0) > 0
  const cardClass = !hasItems
    ? 'bg-[var(--color-surface)] border-[var(--color-border)] hover:bg-[var(--color-surface-2)]'
    : statusBg(worst) + ' hover:brightness-110'

  return (
    <Link
      to={`/cars/${car.id}`}
      className={`block border transition rounded-lg p-4 ${cardClass}`}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div>
          <div className="font-semibold">{car.make} {car.model}</div>
          <div className="text-xs text-[var(--color-text-dim)]">{car.year} • {car.currentMileage.toLocaleString('pl')} km</div>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5 text-xs">
        {counts.overdue > 0 && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-500/15 text-red-400 border border-red-500/30">
            <AlertTriangle className="w-3 h-3" /> {counts.overdue} po terminie
          </span>
        )}
        {counts.soon > 0 && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-400 border border-amber-500/30">
            <Clock className="w-3 h-3" /> {counts.soon} wkrótce
          </span>
        )}
        {!hasItems && (
          <span className="text-[var(--color-text-dim)]">Brak pozycji serwisowych</span>
        )}
        {counts.overdue === 0 && counts.soon === 0 && hasItems && (
          <span className="text-emerald-400">Wszystko w porządku</span>
        )}
      </div>
    </Link>
  )
}
