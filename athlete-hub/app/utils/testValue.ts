/** Metrica quanto basta per leggere un valore digitato: tipo (0 numero, 1 tempo, 2 livello) e unità. */
export interface TestValueMetric {
  dataType: number
  unit: string
}

export type TestValueResult = { ok: true, value: number | null } | { ok: false }

// Ripetuto qui: un import dell'enum non si caricherebbe nei test con la sola rimozione dei tipi
const NUMERIC = 0
const TIME = 1

const NUMBER = /^\d+(?:[.,]\d+)?$/
// minuti:secondi, con i secondi sempre a due cifre (00-59)
const MINUTES_SECONDS = /^(\d+):([0-5]\d(?:[.,]\d+)?)$/

/** Tempo misurato in secondi: l'unico che si può scrivere come minuti:secondi. */
export function isSecondsTime(metric: TestValueMetric): boolean {
  return metric.dataType === TIME && ['s', 'sec'].includes(metric.unit?.trim().toLowerCase())
}

/** Le tastiere numeriche dei telefoni possono non avere né il meno né i due punti. */
export function testValueInputMode(metric: TestValueMetric): 'text' | 'decimal' {
  return metric.dataType === NUMERIC || isSecondsTime(metric) ? 'text' : 'decimal'
}

function toNumber(text: string): number {
  return Number(text.replace(',', '.'))
}

/**
 * Legge il testo digitato senza troncarlo: vuoto → `null`, testo non riconosciuto per intero → `ok: false`.
 * Il meno è ammesso solo per le metriche numeriche (es. Sit and Reach).
 * Il valore è arrotondato a 3 decimali; i tempi restano nell'unità della metrica.
 */
export function parseTestValue(raw: string, metric: TestValueMetric): TestValueResult {
  const text = raw.trim()
  if (!text)
    return { ok: true, value: null }

  const negative = metric.dataType === NUMERIC && text.startsWith('-')
  const digits = negative ? text.slice(1) : text

  let value: number
  const time = isSecondsTime(metric) ? MINUTES_SECONDS.exec(digits) : null
  if (time)
    value = Number(time[1]) * 60 + toNumber(time[2]!)
  else if (NUMBER.test(digits))
    value = toNumber(digits)
  else
    return { ok: false }

  // Si arrotonda il valore senza segno: positivi e negativi si comportano allo stesso modo
  const rounded = Math.round(value * 1000) / 1000
  if (!Number.isFinite(rounded))
    return { ok: false }
  return { ok: true, value: negative && rounded !== 0 ? -rounded : rounded }
}
