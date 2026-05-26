import { useLiveQuery } from 'dexie-react-hooks'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { db } from '../db'
import { TrendingUp } from 'lucide-react'

interface Props {
  carId: number
}

interface Point {
  ts: number
  mileage: number
  source: 'initial' | 'manual' | 'service'
  label: string
}

export default function MileageChart({ carId }: Props) {
  const readings = useLiveQuery(
    () => db.readings.where('carId').equals(carId).toArray(),
    [carId]
  )

  if (readings === undefined) {
    return <div className="text-[var(--color-text-dim)] text-sm">Ładowanie wykresu…</div>
  }

  if (readings.length < 2) {
    return (
      <div className="border border-dashed border-[var(--color-border)] rounded-lg p-6 text-center text-sm text-[var(--color-text-dim)]">
        Aby zobaczyć wykres, potrzebujemy co najmniej 2 odczytów przebiegu.<br />
        Użyj przycisku „Aktualizuj przebieg" lub zaloguj kolejne wykonane serwisy.
      </div>
    )
  }

  const points: Point[] = readings
    .map(r => ({
      ts: r.recordedAt,
      mileage: r.mileage,
      source: r.source,
      label: new Date(r.recordedAt).toLocaleDateString('pl'),
    }))
    .sort((a, b) => a.ts - b.ts)

  // Statystyki
  const first = points[0]
  const last = points[points.length - 1]
  const totalKm = last.mileage - first.mileage
  const totalDays = Math.max(1, Math.round((last.ts - first.ts) / 86_400_000))
  const avgPerMonth = Math.round((totalKm / totalDays) * 30)

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2 text-sm">
        <Stat label="Pierwszy odczyt" value={`${first.mileage.toLocaleString('pl')} km`} sub={first.label} />
        <Stat label="Najnowszy" value={`${last.mileage.toLocaleString('pl')} km`} sub={last.label} />
        <Stat label="Średnio / mies." value={`${avgPerMonth.toLocaleString('pl')} km`} sub={`${totalDays} dni okresu`} />
      </div>
      <div className="h-64 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg p-3">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
            <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" />
            <XAxis
              dataKey="ts"
              type="number"
              domain={['dataMin', 'dataMax']}
              tickFormatter={(t) => new Date(t).toLocaleDateString('pl', { month: 'short', year: '2-digit' })}
              tick={{ fill: 'var(--color-text-dim)', fontSize: 11 }}
              stroke="var(--color-border)"
            />
            <YAxis
              tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
              tick={{ fill: 'var(--color-text-dim)', fontSize: 11 }}
              stroke="var(--color-border)"
              width={40}
            />
            <Tooltip content={<ChartTooltip />} />
            <Line
              type="monotone"
              dataKey="mileage"
              stroke="var(--color-accent)"
              strokeWidth={2}
              dot={{ fill: 'var(--color-accent)', r: 4 }}
              activeDot={{ r: 6 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg p-2.5">
      <div className="text-xs text-[var(--color-text-dim)] flex items-center gap-1"><TrendingUp className="w-3 h-3" /> {label}</div>
      <div className="font-semibold mt-0.5">{value}</div>
      {sub && <div className="text-xs text-[var(--color-text-dim)]">{sub}</div>}
    </div>
  )
}

function ChartTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: Point }> }) {
  if (!active || !payload || payload.length === 0) return null
  const p = payload[0].payload
  const sourceLabel = p.source === 'service' ? 'Po serwisie' : p.source === 'manual' ? 'Aktualizacja' : 'Stan początkowy'
  return (
    <div className="bg-[var(--color-surface-2)] border border-[var(--color-border)] rounded-md px-3 py-2 text-sm shadow-lg">
      <div className="font-medium">{p.mileage.toLocaleString('pl')} km</div>
      <div className="text-xs text-[var(--color-text-dim)]">{p.label} • {sourceLabel}</div>
    </div>
  )
}
