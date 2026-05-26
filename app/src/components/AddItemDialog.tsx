import { useState, useMemo } from 'react'
import { db, type Car, type MaintenanceItem } from '../db'
import { SERVICE_PRESETS, CATEGORY_LABELS, type ServicePreset } from '../presets'
import Modal from './Modal'

interface Props {
  car: Car
  editItem?: MaintenanceItem
  onClose: () => void
}

export default function AddItemDialog({ car, editItem, onClose }: Props) {
  const isEdit = !!editItem
  const today = new Date().toISOString().slice(0, 10)

  const [mode, setMode] = useState<'pick' | 'form'>(isEdit ? 'form' : 'pick')

  const [name, setName] = useState(editItem?.name ?? '')
  const [intervalKm, setIntervalKm] = useState<string>(editItem?.intervalKm != null ? String(editItem.intervalKm) : '')
  const [intervalDays, setIntervalDays] = useState<string>(editItem?.intervalDays != null ? String(editItem.intervalDays) : '')

  // Domyślnie zaczynamy pilnowanie od dziś — ostatnio wykonane = aktualny przebieg + dzisiejsza data.
  // Dzięki temu po dodaniu pozycji od razu widać status (po terminie / wkrótce / OK), a nie szare "Brak historii".
  const [lastDoneKm, setLastDoneKm] = useState<string>(
    editItem?.lastDoneKm != null ? String(editItem.lastDoneKm)
    : isEdit ? ''
    : String(car.currentMileage)
  )
  const [lastDoneAt, setLastDoneAt] = useState<string>(
    editItem?.lastDoneAt ? new Date(editItem.lastDoneAt).toISOString().slice(0, 10)
    : isEdit ? ''
    : today
  )

  const [notes, setNotes] = useState(editItem?.notes ?? '')
  const [saving, setSaving] = useState(false)

  function pickPreset(p: ServicePreset) {
    setName(p.name)
    setIntervalKm(p.intervalKm != null ? String(p.intervalKm) : '')
    setIntervalDays(p.intervalDays != null ? String(p.intervalDays) : '')
    setMode('form')
  }

  function pickCustom() {
    setName('')
    setIntervalKm('')
    setIntervalDays('')
    setMode('form')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    const km = intervalKm.trim() ? Number(intervalKm) : undefined
    const days = intervalDays.trim() ? Number(intervalDays) : undefined
    if (km == null && days == null) {
      alert('Podaj interwał — w km lub w dniach (albo oba).')
      return
    }
    const lastKm = lastDoneKm.trim() ? Number(lastDoneKm) : undefined
    const lastAt = lastDoneAt.trim() ? new Date(lastDoneAt).getTime() : undefined

    setSaving(true)
    if (isEdit && editItem?.id != null) {
      await db.items.update(editItem.id, {
        name: name.trim(),
        intervalKm: km,
        intervalDays: days,
        lastDoneKm: lastKm,
        lastDoneAt: lastAt,
        notes: notes.trim() || undefined,
      })
    } else {
      await db.items.add({
        carId: car.id!,
        name: name.trim(),
        intervalKm: km,
        intervalDays: days,
        lastDoneKm: lastKm,
        lastDoneAt: lastAt,
        notes: notes.trim() || undefined,
        createdAt: Date.now(),
      } as MaintenanceItem)
    }
    setSaving(false)
    onClose()
  }

  const grouped = useMemo(() => {
    const map = new Map<string, ServicePreset[]>()
    for (const p of SERVICE_PRESETS) {
      const key = p.category
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(p)
    }
    return map
  }, [])

  return (
    <Modal title={isEdit ? 'Edytuj pozycję' : 'Dodaj pozycję serwisową'} onClose={onClose} size="lg">
      {mode === 'pick' ? (
        <div className="space-y-4">
          <p className="text-sm text-[var(--color-text-dim)]">Wybierz z gotowych pozycji albo dodaj własną.</p>
          <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
            {[...grouped.entries()].map(([cat, presets]) => (
              <div key={cat}>
                <div className="text-xs uppercase tracking-wider text-[var(--color-text-dim)] mb-1.5">
                  {CATEGORY_LABELS[cat as ServicePreset['category']]}
                </div>
                <div className="grid sm:grid-cols-2 gap-1.5">
                  {presets.map(p => (
                    <button
                      key={p.name}
                      onClick={() => pickPreset(p)}
                      className="text-left px-3 py-2 rounded-md bg-[var(--color-surface-2)] hover:bg-white/10 border border-[var(--color-border)] text-sm"
                    >
                      <div className="font-medium">{p.name}</div>
                      <div className="text-xs text-[var(--color-text-dim)]">
                        {p.intervalKm && <>{p.intervalKm.toLocaleString('pl')} km</>}
                        {p.intervalKm && p.intervalDays && ' • '}
                        {p.intervalDays && <>{p.intervalDays} dni</>}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="border-t border-[var(--color-border)] pt-3 flex justify-between">
            <button onClick={pickCustom} className="px-3 py-2 rounded-md text-sm bg-[var(--color-surface-2)] hover:bg-white/10 border border-[var(--color-border)]">
              + Własna pozycja
            </button>
            <button onClick={onClose} className="px-3 py-2 rounded-md text-sm hover:bg-white/5">Anuluj</button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          <Field label="Nazwa" required>
            <input value={name} onChange={e => setName(e.target.value)} className={inputClass} placeholder="np. Wymiana oleju" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Interwał — kilometry">
              <input type="number" value={intervalKm} onChange={e => setIntervalKm(e.target.value)} className={inputClass} placeholder="15000" />
            </Field>
            <Field label="Interwał — dni">
              <input type="number" value={intervalDays} onChange={e => setIntervalDays(e.target.value)} className={inputClass} placeholder="365" />
            </Field>
          </div>
          <p className="text-xs text-[var(--color-text-dim)]">Możesz podać jeden lub oba — apka liczy „co nastąpi pierwsze".</p>

          <div className="border-t border-[var(--color-border)] pt-3">
            <div className="text-sm font-medium mb-1">Ostatnio wykonane</div>
            <p className="text-xs text-[var(--color-text-dim)] mb-2">
              Domyślnie pilnowanie zaczyna się od dziś. Wpisz historyczną wartość, jeśli serwis był wcześniej — apka odpowiednio policzy ile zostało.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Przebieg (km)">
                <input type="number" value={lastDoneKm} onChange={e => setLastDoneKm(e.target.value)} className={inputClass} />
              </Field>
              <Field label="Data">
                <input type="date" value={lastDoneAt} onChange={e => setLastDoneAt(e.target.value)} className={inputClass} />
              </Field>
            </div>
          </div>

          <Field label="Notatki">
            <textarea value={notes} onChange={e => setNotes(e.target.value)} className={inputClass + ' min-h-[60px]'} />
          </Field>

          <div className="flex justify-between pt-2">
            {!isEdit && (
              <button type="button" onClick={() => setMode('pick')} className="px-3 py-2 rounded-md text-sm hover:bg-white/5">
                ← Wstecz
              </button>
            )}
            <div className="flex gap-2 ml-auto">
              <button type="button" onClick={onClose} className="px-3 py-2 rounded-md text-sm hover:bg-white/5">Anuluj</button>
              <button type="submit" disabled={saving} className="px-4 py-2 rounded-md text-sm font-medium bg-[var(--color-accent)] hover:bg-[var(--color-accent)]/90 text-white disabled:opacity-50">
                {saving ? 'Zapisywanie…' : 'Zapisz'}
              </button>
            </div>
          </div>
        </form>
      )}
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
