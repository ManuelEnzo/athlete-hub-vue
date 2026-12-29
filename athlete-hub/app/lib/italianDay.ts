// "Oggi" per tutta l'interfaccia è il giorno italiano, qualunque sia il fuso del browser.
// Le date sono stringhe di calendario YYYY-MM-DD: i conti si fanno in UTC, dove non c'è cambio d'ora.

const romeFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Europe/Rome',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
})

function romeParts(now: Date): { day: string, hour: number } {
  const parts = Object.fromEntries(romeFormat.formatToParts(now).map(p => [p.type, p.value]))
  return { day: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) }
}

/** Giorno italiano corrente in formato YYYY-MM-DD. */
export function italianToday(now: Date = new Date()): string {
  return romeParts(now).day
}

/** L'ultimo istante del giorno, per i confronti del server con date che hanno anche l'ora. */
export function endOfDay(iso: string): string {
  return `${iso}T23:59:59Z`
}

/** La data spostata di n giorni di calendario. */
export function addDays(iso: string, n: number): string {
  const date = new Date(`${iso}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + n)
  return date.toISOString().slice(0, 10)
}

export interface Night {
  /** Giorno in cui ci si corica: è la data della notte. */
  date: string
  wakeDate: string
}

/**
 * Le ultime notti concluse, dalla più recente. Prima delle 04:00 italiane la notte di ieri
 * è appena iniziata: l'ultima conclusa è quella precedente.
 */
export function lastNights(count: number, now: Date = new Date()): Night[] {
  const { day, hour } = romeParts(now)
  const latest = addDays(day, hour < 4 ? -2 : -1)
  return Array.from({ length: count }, (_, i) => {
    const date = addDays(latest, -i)
    return { date, wakeDate: addDays(date, 1) }
  })
}

/** Le notti che il questionario può proporre: il server non accetta date prima di oggi - 7. */
export function selectableNights(now: Date = new Date()): Night[] {
  const oldest = addDays(italianToday(now), -7)
  return lastNights(7, now).filter(night => night.date >= oldest)
}

/** La notte già scelta, se è ancora tra quelle offerte; altrimenti la più recente. */
export function keepNight(chosen: string, nights: Night[]): string {
  return nights.some(night => night.date === chosen) ? chosen : nights[0]!.date
}

/** Es. "lunedì 14" o, con il mese, "lunedì 14 dicembre". */
export function nightDayLabel(iso: string, locale: string, withMonth: boolean): string {
  const date = new Date(`${iso}T00:00:00Z`)
  const lang = locale === 'it' ? 'it-IT' : 'en-GB'
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(lang, { ...options, timeZone: 'UTC' }).format(date)
  const label = `${part({ weekday: 'long' })} ${date.getUTCDate()}`
  return withMonth ? `${label} ${part({ month: 'long' })}` : label
}
