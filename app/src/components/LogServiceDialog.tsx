import { useState } from 'react'
import { db, type Car, type MaintenanceItem } from '../db'
import Modal from './Modal'

interface Props {
  car: Car
  item: MaintenanceItem
  onClose: () => void
}

export default function LogServiceDialog({ car, item, onClose }: Props) {
  const today = new Date().toISOString().slice(0, 10)
  const [date, setDate] = useState(today)
  const [mileage, setMileage] = useState(String(car.currentMileage))
  const [cost, setCost] = useState('')
  const [notes, setNotes] = useState('')
  const [updateCarMileage, setUpdateCarMileage] = useState(true)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const km = Number(mileage)
    const ts = new Date(date).getTime()
    if (!Number.isFinite(km) || km < 0 || !Number.isFinite(ts)) return
    setSaving(true)
    await db.transaction('rw', db.items, db.logs, db.cars, db.readings, async () => {
      await db.logs.add({
        itemId: item.id!,
        carId: car.id!,
        doneAtMileage: km,
        doneAtDate: ts,
        cost: cost.trim() ? Number(cost) : undefined,
        notes: notes.trim() || undefined,
      })
      await db.items.update(item.id!, { lastDoneKm: km, lastDoneAt: ts })
      // Każdy serwis zapisuje też punkt na osi przebiegu
      await db.readings.add({
        carId: car.id!,
        mileage: km,
        recordedAt: ts,
        source: 'service',
      })
      if (updateCarMileage && km > car.currentMileage) {
        await db.cars.update(car.id!, { currentMileage: km, mileageUpdatedAt: Date.now() })
      }
    })
    setSaving(false)
    onClose()
  }

  return (
    <Modal title={`Wykonano: ${item.name}`} onClose={onClose} size="sm">
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Data wykonania">
            <input type="date" value={date} onChange={e => setDate(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Przebieg (km)">
            <input type="number" value={mileage} onChange={e => setMileage(e.target.value)} className={inputClass} />
          </Field>
        </div>
        <Field label="Koszt (zł, opcjonalnie)">
          <input type="number" step="0.01" value={cost} onChange={e => setCost(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Notatki (opcjonalnie)">
          <textarea value={notes} onChange={e => setNotes(e.target.value)} className={inputClass + ' min-h-[60px]'} placeholder="np. wymieniono z filtrem oleju, ASO XYZ" />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={updateCarMileage} onChange={e => setUpdateCarMileage(e.target.checked)} className="accent-[var(--color-accent)]" />
          <span>Zaktualizuj również aktualny przebieg auta (jeśli ten jest większy)</span>
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-3 py-2 rounded-md text-sm hover:bg-white/5">Anuluj</button>
          <button type="submit" disabled={saving} className="px-4 py-2 rounded-md text-sm font-medium bg-emerald-500 hover:bg-emerald-600 text-white disabled:opacity-50">
            {saving ? 'Zapisywanie…' : 'Zapisz wykonanie'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

const inputClass = 'w-full bg-[var(--color-surface-2)] border border-[var(--color-border)] rounded-md px-3 py-2 text-sm focus:outline-none focus:border-[var(--color-accent)]'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs text-[var(--color-text-dim)] block mb-1">{label}</span>
      {children}
    </label>
  )
}
