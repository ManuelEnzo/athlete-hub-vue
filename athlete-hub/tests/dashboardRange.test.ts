import assert from 'node:assert/strict'
// I test girano con node:test (nessuna dipendenza in più), non con vitest
// eslint-disable-next-line test/no-import-node-test
import { test } from 'node:test'
import { axisLabels, filterAgendaByDate, nextDays, rangeDates, rangeOfDates, toTimeRange } from '../app/lib/dashboardRange.ts'

const noon = new Date('2026-12-29T11:00Z')

test('rangeDates: N giorni sono N giorni di calendario, oggi compreso', () => {
  assert.deepEqual(rangeDates('1d', noon), { from: '2026-12-29', to: '2026-12-29' })
  assert.deepEqual(rangeDates('7d', noon), { from: '2026-12-23', to: '2026-12-29' })
  assert.deepEqual(rangeDates('30d', noon), { from: '2026-11-30', to: '2026-12-29' })
  assert.deepEqual(rangeDates('90d', noon), { from: '2026-10-01', to: '2026-12-29' })
})

test('rangeDates: oltre la mezzanotte italiana l\'intervallo passa al giorno nuovo', () => {
  assert.equal(rangeDates('7d', new Date('2026-12-29T22:59Z')).to, '2026-12-29')
  assert.deepEqual(rangeDates('7d', new Date('2026-12-29T23:00Z')), { from: '2026-12-24', to: '2026-12-30' })
})

test('toTimeRange: un valore salvato sconosciuto vale 7 giorni', () => {
  assert.equal(toTimeRange('30d'), '30d')
  assert.equal(toTimeRange('1y'), '7d')
  assert.equal(toTimeRange('toString'), '7d')
  assert.equal(toTimeRange(undefined), '7d')
})

test('filterAgendaByDate: confronta il giorno scritto, estremi compresi', () => {
  const items = [
    { scheduledAt: '2026-12-29T23:30:00' },
    { scheduledAt: '2026-12-30T00:15:00' },
    { scheduledAt: '2026-12-31T23:59:00' },
    { scheduledAt: '2027-01-01T00:00:00' },
  ]
  assert.deepEqual(filterAgendaByDate(items, '2026-12-30', '2026-12-31'), items.slice(1, 3))
})

test('filterAgendaByDate: un estremo vuoto non limita', () => {
  const items = [{ scheduledAt: '2026-12-29T10:00:00' }, { scheduledAt: '2027-01-05T10:00:00' }]
  assert.deepEqual(filterAgendaByDate(items, '', ''), items)
  assert.deepEqual(filterAgendaByDate(items, '2027-01-01', ''), items.slice(1))
  assert.deepEqual(filterAgendaByDate(items, '', '2027-01-01'), items.slice(0, 1))
})

test('axisLabels: poche etichette restano tutte', () => {
  assert.deepEqual(axisLabels(['a', 'b', 'c'], 6), ['a', 'b', 'c'])
})

test('axisLabels: con molte barre ne scrive al massimo N, compresa l\'ultima', () => {
  const labels = Array.from({ length: 90 }, (_, i) => String(i))
  const shown = axisLabels(labels, 6)
  assert.equal(shown.length, 90)
  assert.ok(shown.filter(Boolean).length <= 6)
  assert.equal(shown[89], '89')
})

test('rangeOfDates: dall\'intervallo dei dati si risale all\'opzione scelta', () => {
  for (const range of ['1d', '7d', '30d', '90d'] as const)
    assert.equal(rangeOfDates(rangeDates(range, noon)), range)
})

test('nextDays: i prossimi N giorni, oggi compreso, sul giorno italiano', () => {
  assert.deepEqual(nextDays(7, noon), { from: '2026-12-29', to: '2027-01-04' })
  assert.deepEqual(nextDays(30, noon), { from: '2026-12-29', to: '2027-01-27' })
  assert.equal(nextDays(7, new Date('2026-12-29T23:00Z')).from, '2026-12-30')
})

test('axisLabels: con 7 etichette una settimana le scrive tutte', () => {
  const week = ['1', '2', '3', '4', '5', '6', '7']
  assert.deepEqual(axisLabels(week, 7), week)
})
