import assert from 'node:assert/strict'
// I test girano con node:test (nessuna dipendenza in più), non con vitest
// eslint-disable-next-line test/no-import-node-test
import { test } from 'node:test'
import { addDays, endOfDay, italianToday, keepNight, lastNights, nightDayLabel, selectableNights } from '../app/lib/italianDay.ts'

function at(iso: string) {
  return new Date(iso)
}

test('italianToday: il giorno è quello di Roma, d\'estate e d\'inverno', () => {
  assert.equal(italianToday(at('2026-07-14T22:30Z')), '2026-07-15')
  assert.equal(italianToday(at('2026-07-14T21:59Z')), '2026-07-14')
  assert.equal(italianToday(at('2026-12-15T22:30Z')), '2026-12-15')
  assert.equal(italianToday(at('2026-12-15T23:00Z')), '2026-12-16')
})

test('addDays: date di calendario, anche attraverso i cambi d\'ora, mesi e anni', () => {
  assert.equal(addDays('2026-03-28', 1), '2026-03-29')
  assert.equal(addDays('2026-03-29', 1), '2026-03-30')
  assert.equal(addDays('2026-10-24', 1), '2026-10-25')
  assert.equal(addDays('2026-10-25', 1), '2026-10-26')
  assert.equal(addDays('2026-10-31', -7), '2026-10-24')
  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
  assert.equal(addDays('2028-03-01', -1), '2028-02-29')
  assert.equal(addDays('2026-12-29', 0), '2026-12-29')
})

test('lastNights: alle 03:59 italiane l\'ultima notte conclusa è quella di due giorni prima', () => {
  assert.deepEqual(lastNights(2, at('2026-12-15T02:59Z')), [
    { date: '2026-12-13', wakeDate: '2026-12-14' },
    { date: '2026-12-12', wakeDate: '2026-12-13' },
  ])
})

test('lastNights: dalle 04:00 italiane è quella di ieri', () => {
  assert.deepEqual(lastNights(2, at('2026-12-15T03:00Z')), [
    { date: '2026-12-14', wakeDate: '2026-12-15' },
    { date: '2026-12-13', wakeDate: '2026-12-14' },
  ])
  // d'estate le 04:00 italiane sono le 02:00 UTC
  assert.equal(lastNights(1, at('2026-07-15T01:59Z'))[0]!.date, '2026-07-13')
  assert.equal(lastNights(1, at('2026-07-15T02:00Z'))[0]!.date, '2026-07-14')
  // mezzanotte italiana: non è "ora 24" del giorno prima
  assert.equal(lastNights(1, at('2026-12-14T23:00Z'))[0]!.date, '2026-12-13')
})

test('selectableNights: non oltre oggi - 7, quindi 6 notti prima delle 04:00 e 7 dopo', () => {
  const early = selectableNights(at('2026-12-14T23:30Z'))
  assert.equal(early.length, 6)
  assert.equal(early[0]!.date, '2026-12-13')
  assert.equal(early.at(-1)!.date, '2026-12-08')

  const later = selectableNights(at('2026-12-15T09:00Z'))
  assert.equal(later.length, 7)
  assert.equal(later[0]!.date, '2026-12-14')
  assert.equal(later.at(-1)!.date, '2026-12-08')
})

test('nightDayLabel: giorno della settimana e numero, mese a richiesta, senza spostamenti di fuso', () => {
  assert.equal(nightDayLabel('2026-12-14', 'it', false), 'lunedì 14')
  assert.equal(nightDayLabel('2026-12-15', 'it', true), 'martedì 15 dicembre')
  assert.equal(nightDayLabel('2026-11-30', 'it', true), 'lunedì 30 novembre')
  assert.equal(nightDayLabel('2026-12-14', 'en', false), 'Monday 14')
  assert.equal(nightDayLabel('2026-12-15', 'en', true), 'Tuesday 15 December')
})

test('keepNight: resta la notte scelta se è ancora offerta, altrimenti la più recente', () => {
  const nights = selectableNights(at('2026-12-20T10:00Z'))
  assert.equal(keepNight('2026-12-15', nights), '2026-12-15')
  assert.equal(keepNight('2026-12-01', nights), '2026-12-19')
})

test('endOfDay: l\'ultimo istante del giorno, per non perdere gli eventi con un orario', () => {
  assert.equal(endOfDay('2026-12-29'), '2026-12-29T23:59:59Z')
})
