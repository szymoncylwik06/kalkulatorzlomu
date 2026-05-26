import type { Car, MaintenanceItem } from '../db'

export type ItemStatus = 'overdue' | 'soon' | 'ok' | 'never'

export interface ItemAnalysis {
  status: ItemStatus
  // Najbliższy termin wg km
  nextDueKm?: number
  kmRemaining?: number
  // Najbliższy termin wg czasu
  nextDueDate?: number
  daysRemaining?: number
  // Co decyduje (km czy data) — to z mniejszą rezerwą
  drivenBy: 'km' | 'date' | 'none'
  // Krótki opis statusu po polsku
  label: string
}

const DAY_MS = 24 * 60 * 60 * 1000

// Próg "wkrótce" — 30% interwału do końca = żółty kafelek
const SOON_PCT = 0.30

export function analyzeItem(item: MaintenanceItem, car: Car, now: number = Date.now()): ItemAnalysis {
  const hasKmHistory = item.intervalKm != null && item.lastDoneKm != null
  const hasDateHistory = item.intervalDays != null && item.lastDoneAt != null

  // Brak danych historycznych — pokażemy tylko interwał
  if (!hasKmHistory && !hasDateHistory) {
    return {
      status: 'never',
      drivenBy: 'none',
      label: 'Brak historii — oznacz pierwszy serwis',
    }
  }

  let kmRemaining: number | undefined
  let nextDueKm: number | undefined
  if (hasKmHistory) {
    nextDueKm = item.lastDoneKm! + item.intervalKm!
    kmRemaining = nextDueKm - car.currentMileage
  }

  let daysRemaining: number | undefined
  let nextDueDate: number | undefined
  if (hasDateHistory) {
    nextDueDate = item.lastDoneAt! + item.intervalDays! * DAY_MS
    daysRemaining = Math.ceil((nextDueDate - now) / DAY_MS)
  }

  // Rozstrzygamy "co pierwsze" — wybieramy ten wymiar, w którym mniej zostało
  // (przeliczamy do wspólnej skali: procent zużycia interwału)
  let drivenBy: 'km' | 'date' = 'km'
  if (hasKmHistory && hasDateHistory) {
    const kmUsedPct = (item.intervalKm! - kmRemaining!) / item.intervalKm!
    const dayUsedPct = (item.intervalDays! - daysRemaining!) / item.intervalDays!
    drivenBy = kmUsedPct >= dayUsedPct ? 'km' : 'date'
  } else if (hasDateHistory) {
    drivenBy = 'date'
  }

  // Status = najgorszy z dwóch wymiarów (próg "wkrótce" = 30% interwału)
  const kmStatus: ItemStatus | null = hasKmHistory
    ? kmRemaining! < 0 ? 'overdue'
    : kmRemaining! <= item.intervalKm! * SOON_PCT ? 'soon'
    : 'ok'
    : null

  const dateStatus: ItemStatus | null = hasDateHistory
    ? daysRemaining! < 0 ? 'overdue'
    : daysRemaining! <= item.intervalDays! * SOON_PCT ? 'soon'
    : 'ok'
    : null

  const status = worstOfTwo(kmStatus, dateStatus)

  return {
    status,
    nextDueKm,
    kmRemaining,
    nextDueDate,
    daysRemaining,
    drivenBy,
    label: buildLabel(status, drivenBy, kmRemaining, daysRemaining),
  }
}

function worstOfTwo(a: ItemStatus | null, b: ItemStatus | null): ItemStatus {
  const order: ItemStatus[] = ['overdue', 'soon', 'ok', 'never']
  const candidates = [a, b].filter((s): s is ItemStatus => s !== null)
  for (const s of order) if (candidates.includes(s)) return s
  return 'never'
}

export function worstStatus(statuses: ItemStatus[]): ItemStatus {
  if (statuses.length === 0) return 'never'
  const order: ItemStatus[] = ['overdue', 'soon', 'ok', 'never']
  for (const s of order) if (statuses.includes(s)) return s
  return 'never'
}

function buildLabel(
  status: ItemStatus,
  drivenBy: 'km' | 'date' | 'none',
  kmRemaining?: number,
  daysRemaining?: number,
): string {
  if (status === 'never') return 'Brak historii'
  if (status === 'overdue') {
    if (drivenBy === 'km' && kmRemaining != null) return `Po terminie o ${Math.abs(kmRemaining).toLocaleString('pl')} km`
    if (drivenBy === 'date' && daysRemaining != null) return `Po terminie o ${Math.abs(daysRemaining)} dni`
    return 'Po terminie'
  }
  if (status === 'soon') {
    if (drivenBy === 'km' && kmRemaining != null) return `Zostało ${kmRemaining.toLocaleString('pl')} km`
    if (drivenBy === 'date' && daysRemaining != null) return `Zostało ${daysRemaining} dni`
    return 'Wkrótce'
  }
  // ok
  const parts: string[] = []
  if (kmRemaining != null) parts.push(`${kmRemaining.toLocaleString('pl')} km`)
  if (daysRemaining != null) parts.push(`${daysRemaining} dni`)
  return parts.length ? `Zostało ${parts.join(' lub ')}` : 'OK'
}

export function statusColor(status: ItemStatus): string {
  switch (status) {
    case 'overdue': return 'text-[var(--color-danger)]'
    case 'soon': return 'text-[var(--color-warn)]'
    case 'ok': return 'text-[var(--color-success)]'
    case 'never': return 'text-[var(--color-text-dim)]'
  }
}

export function statusBg(status: ItemStatus): string {
  switch (status) {
    case 'overdue': return 'bg-red-500/10 border-red-500/40'
    case 'soon': return 'bg-amber-500/10 border-amber-500/40'
    case 'ok': return 'bg-emerald-500/10 border-emerald-500/40'
    case 'never': return 'bg-white/5 border-white/10'
  }
}

export function statusPriority(status: ItemStatus): number {
  return { overdue: 0, soon: 1, never: 2, ok: 3 }[status]
}
