import { useState, useEffect } from 'react'
import { db, type Car } from '../db'
import Modal from './Modal'

interface Props {
  car?: Car
  onClose: () => void
}

export default function CarFormDialog({ car, onClose }: Props) {
  const [make, setMake] = useState(car?.make ?? '')
  const [model, setModel] = useState(car?.model ?? '')
  const [year, setYear] = useState<string>(String(car?.year ?? new Date().getFullYear()))
  const [vin, setVin] = useState(car?.vin ?? '')
  const [mileage, setMileage] = useState<string>(String(car?.currentMileage ?? 0))
  const [notes, setNotes] = useState(car?.notes ?? '')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!make.trim() || !model.trim()) return
    setSaving(true)
    const now = Date.now()
    const data: Omit<Car, 'id'> = {
      make: make.trim(),
      model: model.trim(),
      year: Number(year) || new Date().getFullYear(),
      vin: vin.trim() || undefined,
      currentMileage: Number(mileage) || 0,
      mileageUpdatedAt: now,
      notes: notes.trim() || undefined,
      createdAt: car?.createdAt ?? now,
    }
    if (car?.id != null) {
      await db.cars.update(car.id, data)
    } else {
      const newId = await db.cars.add(data as Car)
      // Pierwszy odczyt przebiegu, żeby wykres miał punkt startowy
      await db.readings.add({
        carId: newId,
        mileage: data.currentMileage,
        recordedAt: now,
        source: 'initial',
      })
    }
    setSaving(false)
    onClose()
  }

  return (
    <Modal title={car ? 'Edytuj auto' : 'Dodaj auto'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Marka" required>
            <input value={make} onChange={e => setMake(e.target.value)} className={inputClass} placeholder="Toyota" />
          </Field>
          <Field label="Model" required>
            <input value={model} onChange={e => setModel(e.target.value)} className={inputClass} placeholder="Corolla" />
          </Field>
          <Field label="Rok produkcji">
            <input type="number" value={year} onChange={e => setYear(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Aktualny przebieg (km)">
            <input type="number" value={mileage} onChange={e => setMileage(e.target.value)} className={inputClass} />
          </Field>
        </div>
        <Field label="VIN (opcjonalnie)">
          <input value={vin} onChange={e => setVin(e.target.value)} className={inputClass} placeholder="np. JT2EE10E000123456" />
        </Field>
        <Field label="Notatki">
          <textarea value={notes} onChange={e => setNotes(e.target.value)} className={inputClass + ' min-h-[60px]'} />
        </Field>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-3 py-2 rounded-md text-sm hover:bg-white/5">
            Anuluj
          </button>
          <button type="submit" disabled={saving} className="px-4 py-2 rounded-md text-sm font-medium bg-[var(--color-accent)] hover:bg-[var(--color-accent)]/90 text-white disabled:opacity-50">
            {saving ? 'Zapisywanie…' : 'Zapisz'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

const inputClass = 'w-full bg-[var(--color-surface-2)] border border-[var(--color-border)] rounded-md px-3 py-2 text-sm focus:outline-none focus:border-[var(--color-accent)]'

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs text-[var(--color-text-dim)] block mb-1">{label}{required && <span className="text-red-400"> *</span>}</span>
      {children}
    </label>
  )
}
