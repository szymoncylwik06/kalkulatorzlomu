import { useState } from 'react'
import { db, type Car } from '../db'
import Modal from './Modal'

export default function UpdateMileageDialog({ car, onClose }: { car: Car; onClose: () => void }) {
  const [mileage, setMileage] = useState(String(car.currentMileage))
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const n = Number(mileage)
    if (!Number.isFinite(n) || n < 0) return
    if (n < car.currentMileage) {
      if (!confirm(`Nowy przebieg (${n.toLocaleString('pl')} km) jest mniejszy niż aktualny (${car.currentMileage.toLocaleString('pl')} km). Kontynuować?`)) return
    }
    setSaving(true)
    const ts = Date.now()
    await db.transaction('rw', db.cars, db.readings, async () => {
      await db.cars.update(car.id!, { currentMileage: n, mileageUpdatedAt: ts })
      await db.readings.add({
        carId: car.id!,
        mileage: n,
        recordedAt: ts,
        source: 'manual',
      })
    })
    setSaving(false)
    onClose()
  }

  return (
    <Modal title="Aktualizuj przebieg" onClose={onClose} size="sm">
      <form onSubmit={handleSubmit} className="space-y-3">
        <label className="block">
          <span className="text-xs text-[var(--color-text-dim)] block mb-1">Aktualny przebieg (km)</span>
          <input
            type="number"
            value={mileage}
            onChange={e => setMileage(e.target.value)}
            autoFocus
            className="w-full bg-[var(--color-surface-2)] border border-[var(--color-border)] rounded-md px-3 py-2 text-base focus:outline-none focus:border-[var(--color-accent)]"
          />
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-3 py-2 rounded-md text-sm hover:bg-white/5">Anuluj</button>
          <button type="submit" disabled={saving} className="px-4 py-2 rounded-md text-sm font-medium bg-[var(--color-accent)] hover:bg-[var(--color-accent)]/90 text-white disabled:opacity-50">
            Zapisz
          </button>
        </div>
      </form>
    </Modal>
  )
}
