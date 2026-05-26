import { useLiveQuery } from 'dexie-react-hooks'
import { Trash2, History, Wrench } from 'lucide-react'
import { db } from '../db'

interface Props {
  carId: number
}

export default function ServiceHistory({ carId }: Props) {
  const logs = useLiveQuery(
    () => db.logs.where('carId').equals(carId).toArray(),
    [carId]
  )
  const items = useLiveQuery(
    () => db.items.where('carId').equals(carId).toArray(),
    [carId]
  )

  if (logs === undefined || items === undefined) {
    return <div className="text-[var(--color-text-dim)] text-sm">Ładowanie historii…</div>
  }

  if (logs.length === 0) {
    return (
      <div className="border border-dashed border-[var(--color-border)] rounded-lg p-6 text-center text-sm text-[var(--color-text-dim)]">
        Brak zalogowanych serwisów. Kliknij „Wykonane" przy pozycji, aby zapisać pierwszy.
      </div>
    )
  }

  const itemNames = new Map(items.map(i => [i.id!, i.name]))
  const sorted = [...logs].sort((a, b) => b.doneAtDate - a.doneAtDate)

  const totalCost = logs.reduce((s, l) => s + (l.cost ?? 0), 0)

  async function handleDelete(logId: number) {
    if (!confirm('Usunąć ten wpis z historii? Operacja nie cofa zmiany "ostatnio wykonane" przy pozycji.')) return
    await db.logs.delete(logId)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm">
        <span className="text-[var(--color-text-dim)] flex items-center gap-1.5">
          <History className="w-4 h-4" /> {logs.length} wpis{logs.length === 1 ? '' : logs.length < 5 ? 'y' : 'ów'} historii
        </span>
        {totalCost > 0 && (
          <span className="text-[var(--color-text-dim)]">
            Suma kosztów: <span className="text-[var(--color-text)] font-medium">{totalCost.toLocaleString('pl')} zł</span>
          </span>
        )}
      </div>
      <div className="space-y-2">
        {sorted.map(log => {
          const itemName = itemNames.get(log.itemId) ?? '(usunięta pozycja)'
          return (
            <div key={log.id} className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg p-3 flex flex-wrap items-start gap-3">
              <Wrench className="w-4 h-4 text-[var(--color-accent)] mt-0.5 shrink-0" />
              <div className="flex-1 min-w-[200px]">
                <div className="font-medium">{itemName}</div>
                <div className="text-xs text-[var(--color-text-dim)] mt-0.5">
                  {new Date(log.doneAtDate).toLocaleDateString('pl', { day: '2-digit', month: 'long', year: 'numeric' })}
                  {' • '}
                  {log.doneAtMileage.toLocaleString('pl')} km
                  {log.cost != null && <> • {log.cost.toLocaleString('pl')} zł</>}
                </div>
                {log.notes && (
                  <div className="text-sm text-[var(--color-text-dim)] mt-1 italic">„{log.notes}"</div>
                )}
              </div>
              <button
                onClick={() => handleDelete(log.id!)}
                className="p-1.5 rounded-md hover:bg-red-500/20 text-red-400"
                title="Usuń wpis"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
