import { useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, Edit2, Plus, Gauge, Trash2, CheckCircle2, LineChart, History } from 'lucide-react'
import { db, type MaintenanceItem } from '../db'
import { analyzeItem, statusBg, statusColor, statusPriority, type ItemAnalysis } from '../lib/maintenance'
import CarFormDialog from '../components/CarFormDialog'
import UpdateMileageDialog from '../components/UpdateMileageDialog'
import AddItemDialog from '../components/AddItemDialog'
import LogServiceDialog from '../components/LogServiceDialog'
import MileageChart from '../components/MileageChart'
import ServiceHistory from '../components/ServiceHistory'

export default function CarDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const carId = Number(id)

  const car = useLiveQuery(() => db.cars.get(carId), [carId])
  const items = useLiveQuery(() => db.items.where('carId').equals(carId).toArray(), [carId])

  const [editingCar, setEditingCar] = useState(false)
  const [updatingMileage, setUpdatingMileage] = useState(false)
  const [addingItem, setAddingItem] = useState(false)
  const [loggingItem, setLoggingItem] = useState<MaintenanceItem | null>(null)
  const [editingItem, setEditingItem] = useState<MaintenanceItem | null>(null)

  if (car === undefined) return <p className="text-[var(--color-text-dim)]">Ładowanie…</p>
  if (car === null) {
    return (
      <div className="text-center py-10">
        <p className="text-[var(--color-text-dim)] mb-4">Nie znaleziono takiego auta.</p>
        <Link to="/cars" className="text-[var(--color-accent)] hover:underline">Wróć do listy</Link>
      </div>
    )
  }

  const analyzed = (items ?? [])
    .map(it => ({ item: it, analysis: analyzeItem(it, car) }))
    .sort((a, b) => statusPriority(a.analysis.status) - statusPriority(b.analysis.status))

  async function handleDeleteCar() {
    if (!confirm(`Usunąć auto ${car!.make} ${car!.model}? Wszystkie pozycje serwisowe i historia zostaną skasowane.`)) return
    await db.transaction('rw', db.cars, db.items, db.logs, async () => {
      await db.logs.where('carId').equals(carId).delete()
      await db.items.where('carId').equals(carId).delete()
      await db.cars.delete(carId)
    })
    navigate('/cars')
  }

  async function handleDeleteItem(itemId: number) {
    if (!confirm('Usunąć tę pozycję serwisową wraz z historią?')) return
    await db.transaction('rw', db.items, db.logs, async () => {
      await db.logs.where('itemId').equals(itemId).delete()
      await db.items.delete(itemId)
    })
  }

  return (
    <div className="space-y-5">
      <Link to="/cars" className="inline-flex items-center gap-1 text-sm text-[var(--color-text-dim)] hover:text-[var(--color-text)]">
        <ArrowLeft className="w-4 h-4" /> Wszystkie pojazdy
      </Link>

      {/* Header auta */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{car.make} {car.model}</h1>
            <p className="text-sm text-[var(--color-text-dim)]">
              {car.year}{car.vin ? ` • VIN: ${car.vin}` : ''}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setUpdatingMileage(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md bg-[var(--color-surface-2)] hover:bg-white/10 border border-[var(--color-border)]"
            >
              <Gauge className="w-4 h-4" /> Aktualizuj przebieg
            </button>
            <button
              onClick={() => setEditingCar(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md bg-[var(--color-surface-2)] hover:bg-white/10 border border-[var(--color-border)]"
            >
              <Edit2 className="w-4 h-4" /> Edytuj
            </button>
            <button
              onClick={handleDeleteCar}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30"
            >
              <Trash2 className="w-4 h-4" /> Usuń
            </button>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <Gauge className="w-5 h-5 text-[var(--color-accent)]" />
          <span className="text-xl font-semibold">{car.currentMileage.toLocaleString('pl')} km</span>
          <span className="text-xs text-[var(--color-text-dim)]">
            (aktualizowane: {new Date(car.mileageUpdatedAt).toLocaleDateString('pl')})
          </span>
        </div>
        {car.notes && <p className="mt-2 text-sm text-[var(--color-text-dim)]">{car.notes}</p>}
      </div>

      {/* Pozycje serwisowe */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Pozycje serwisowe</h2>
        <button
          onClick={() => setAddingItem(true)}
          className="flex items-center gap-1.5 bg-[var(--color-accent)] hover:bg-[var(--color-accent)]/90 text-white px-3 py-2 rounded-md text-sm font-medium"
        >
          <Plus className="w-4 h-4" /> Dodaj pozycję
        </button>
      </div>

      {items === undefined ? (
        <p className="text-[var(--color-text-dim)]">Ładowanie…</p>
      ) : items.length === 0 ? (
        <div className="border border-dashed border-[var(--color-border)] rounded-lg p-8 text-center text-[var(--color-text-dim)]">
          Brak pozycji. Dodaj pierwszą — np. wymianę oleju lub przegląd techniczny.
        </div>
      ) : (
        <div className="space-y-2">
          {analyzed.map(({ item, analysis }) => (
            <ItemRow
              key={item.id}
              item={item}
              analysis={analysis}
              onLog={() => setLoggingItem(item)}
              onEdit={() => setEditingItem(item)}
              onDelete={() => handleDeleteItem(item.id!)}
            />
          ))}
        </div>
      )}

      {/* Wykres przebiegu w czasie */}
      <div className="pt-2">
        <h2 className="text-lg font-semibold flex items-center gap-2 mb-3">
          <LineChart className="w-5 h-5 text-[var(--color-accent)]" />
          Przebieg w czasie
        </h2>
        <MileageChart carId={carId} />
      </div>

      {/* Historia serwisów */}
      <div className="pt-2">
        <h2 className="text-lg font-semibold flex items-center gap-2 mb-3">
          <History className="w-5 h-5 text-[var(--color-accent)]" />
          Historia serwisów
        </h2>
        <ServiceHistory carId={carId} />
      </div>

      {editingCar && <CarFormDialog car={car} onClose={() => setEditingCar(false)} />}
      {updatingMileage && <UpdateMileageDialog car={car} onClose={() => setUpdatingMileage(false)} />}
      {addingItem && <AddItemDialog car={car} onClose={() => setAddingItem(false)} />}
      {loggingItem && <LogServiceDialog car={car} item={loggingItem} onClose={() => setLoggingItem(null)} />}
      {editingItem && <AddItemDialog car={car} editItem={editingItem} onClose={() => setEditingItem(null)} />}
    </div>
  )
}

function ItemRow({
  item, analysis, onLog, onEdit, onDelete,
}: {
  item: MaintenanceItem
  analysis: ItemAnalysis
  onLog: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <div className={`border rounded-lg p-3 flex flex-wrap items-center gap-3 ${statusBg(analysis.status)}`}>
      <div className="flex-1 min-w-[200px]">
        <div className="font-medium">{item.name}</div>
        <div className={`text-sm ${statusColor(analysis.status)}`}>{analysis.label}</div>
        <div className="text-xs text-[var(--color-text-dim)] mt-0.5">
          {item.intervalKm && <>Co {item.intervalKm.toLocaleString('pl')} km</>}
          {item.intervalKm && item.intervalDays && ' • '}
          {item.intervalDays && <>Co {formatDaysHuman(item.intervalDays)}</>}
        </div>
      </div>
      <div className="flex gap-1">
        <button
          onClick={onLog}
          className="flex items-center gap-1 px-3 py-1.5 text-sm rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30"
          title="Oznacz jako wykonane"
        >
          <CheckCircle2 className="w-4 h-4" /> Wykonane
        </button>
        <button
          onClick={onEdit}
          className="p-1.5 rounded-md hover:bg-white/10 text-[var(--color-text-dim)]"
          title="Edytuj"
        >
          <Edit2 className="w-4 h-4" />
        </button>
        <button
          onClick={onDelete}
          className="p-1.5 rounded-md hover:bg-red-500/20 text-red-400"
          title="Usuń"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}

function formatDaysHuman(d: number): string {
  if (d % 365 === 0) return `${d / 365} ${pluralLata(d / 365)}`
  if (d % 30 === 0) return `${d / 30} mies.`
  return `${d} dni`
}

function pluralLata(n: number): string {
  if (n === 1) return 'rok'
  if (n >= 2 && n <= 4) return 'lata'
  return 'lat'
}
