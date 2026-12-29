// Intervallo del grafico del carico e filtro per data dell'agenda (dashboard).
import { isoDatePart } from './injuryDays.ts'
import { addDays, italianToday } from './italianDay.ts'

const RANGE_DAYS = { '1d': 1, '7d': 7, '30d': 30, '90d': 90 } as const

export type TimeRange = keyof typeof RANGE_DAYS

/** Un valore salvato che non è tra quelli offerti vale 7 giorni. */
export function toTimeRange(value: unknown): TimeRange {
  return typeof value === 'string' && Object.hasOwn(RANGE_DAYS, value) ? value as TimeRange : '7d'
}

/** N giorni di calendario italiani, oggi compreso: da oggi - (N - 1) a oggi. */
export function rangeDates(range: TimeRange, now: Date = new Date()): { from: string, to: string } {
  const to = italianToday(now)
  return { from: addDays(to, 1 - RANGE_DAYS[range]), to }
}

/** L'opzione a cui corrisponde un intervallo già richiesto. */
export function rangeOfDates({ from, to }: { from: string, to: string }): TimeRange {
  return toTimeRange(`${(Date.parse(to) - Date.parse(from)) / 86400000 + 1}d`)
}

/** I prossimi n giorni italiani, oggi compreso. */
export function nextDays(n: number, now: Date = new Date()): { from: string, to: string } {
  const from = italianToday(now)
  return { from, to: addDays(from, n - 1) }
}

/** Appuntamenti tra le due date YYYY-MM-DD, estremi compresi; un estremo vuoto non limita. */
export function filterAgendaByDate<T extends { scheduledAt: string }>(items: T[], from: string, to: string): T[] {
  return items.filter((item) => {
    const day = isoDatePart(item.scheduledAt)
    return (!from || day >= from) && (!to || day <= to)
  })
}

/** Etichette dell'asse: al massimo maxTicks scritte, contando dall'ultima; le altre vuote. */
export function axisLabels(labels: string[], maxTicks: number): string[] {
  const step = Math.ceil(labels.length / maxTicks) || 1
  return labels.map((label, i) => (labels.length - 1 - i) % step === 0 ? label : '')
}
