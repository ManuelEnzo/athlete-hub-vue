// Date degli infortuni: sono date di calendario (senza ora), si confrontano come tali.

function pad(n: number) {
  return String(n).padStart(2, '0')
}

/** Data di oggi (fuso del browser) in formato YYYY-MM-DD, per i campi <input type="date">. */
export function localIsoToday(): string {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Parte data (YYYY-MM-DD) di un valore ISO restituito dall'API. */
export function isoDatePart(value: string): string {
  return value.split('T')[0] ?? value
}

/** Data dell'infortunio da mostrare, senza spostamenti dovuti al fuso orario. */
export function formatInjuryDate(value: string): string {
  const [y, m, d] = isoDatePart(value).split('-').map(Number)
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1).toLocaleDateString()
}

/** Giorni di calendario trascorsi da una data ISO fino a oggi (mai negativi). */
export function daysSince(value: string): number {
  const [y, m, d] = isoDatePart(value).split('-').map(Number)
  const start = Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1)
  const now = new Date()
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.max(0, Math.round((today - start) / 86400000))
}

/**
 * Giorni di stop: per un infortunio rientrato è il valore salvato (fino al rientro),
 * per uno ancora in corso sono i giorni trascorsi dall'inizio.
 */
export function injuryDaysOut(injury: { date: string, daysOut: number }, returned: boolean): number {
  return returned ? injury.daysOut : daysSince(injury.date)
}
