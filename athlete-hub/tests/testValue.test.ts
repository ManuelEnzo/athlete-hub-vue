import assert from 'node:assert/strict'
// I test girano con node:test (nessuna dipendenza in più), non con vitest
// eslint-disable-next-line test/no-import-node-test
import { test } from 'node:test'
import { isSecondsTime, parseTestValue, testValueInputMode } from '../app/utils/testValue.ts'

const numeric = { dataType: 0, unit: 'cm' }
const seconds = { dataType: 1, unit: 's' }
const millis = { dataType: 1, unit: 'ms' }
const level = { dataType: 2, unit: 'lv' }

function accepts(raw: string, metric: { dataType: number, unit: string }, value: number | null) {
  assert.deepEqual(parseTestValue(raw, metric), { ok: true, value }, `"${raw}"`)
}

function rejects(raw: string, metric: { dataType: number, unit: string }) {
  assert.deepEqual(parseTestValue(raw, metric), { ok: false }, `"${raw}"`)
}

test('cella vuota: nessun valore, con qualsiasi metrica', () => {
  for (const metric of [numeric, seconds, millis, level]) {
    accepts('', metric, null)
    accepts('  ', metric, null)
  }
})

test('numeri con virgola o punto, zero compreso', () => {
  accepts('45', numeric, 45)
  accepts('45,5', numeric, 45.5)
  accepts('45.5', numeric, 45.5)
  accepts(' 45,5 ', numeric, 45.5)
  accepts('0', numeric, 0)
  accepts('17.2', level, 17.2)
})

test('numeri negativi solo per le metriche numeriche', () => {
  accepts('-4', numeric, -4)
  accepts('-4,5', numeric, -4.5)
  accepts(' -4.5 ', numeric, -4.5)
  accepts('-0', numeric, 0)
  accepts('-3,14159', numeric, -3.142)
  for (const metric of [seconds, millis, level]) {
    rejects('-4', metric)
    rejects('-4,5', metric)
  }
  rejects('-1:23', seconds)
})

test('tastiera: testo dove servono il meno o i due punti', () => {
  assert.equal(testValueInputMode(numeric), 'text')
  assert.equal(testValueInputMode(seconds), 'text')
  assert.equal(testValueInputMode(millis), 'decimal')
  assert.equal(testValueInputMode(level), 'decimal')
})

test('tempi in secondi, anche come minuti:secondi', () => {
  accepts('1:23.40', seconds, 83.4)
  accepts('1:23,4', seconds, 83.4)
  accepts('0:59', seconds, 59)
  accepts('3,52', seconds, 3.52)
  accepts('1:23', { dataType: 1, unit: ' S ' }, 83)
  accepts('1:23,40', { dataType: 1, unit: 'sec' }, 83.4)
  accepts('1:23', { dataType: 1, unit: ' SEC ' }, 83)
})

test('risultato arrotondato a 3 decimali', () => {
  accepts('3,14159', numeric, 3.142)
  accepts('1:00,0004', seconds, 60)
})

test('minuti:secondi solo per i tempi in secondi', () => {
  rejects('1:23', millis)
  rejects('1:23', { dataType: 1, unit: 'secondi' })
  rejects('1:23', { dataType: 1, unit: 'min' })
  rejects('1:23', numeric)
  rejects('1:23', level)
  rejects('1:23', { dataType: 0, unit: 's' })
  rejects('1:75', seconds)
  rejects('1:5', seconds)
  rejects('1:02:03', seconds)
})

test('testi che non sono un numero', () => {
  for (const raw of ['12abc', '1.234,5', '-', '- 4', '--4', '+4', ',', '1e3', '.5', '5,', '9'.repeat(400)])
    rejects(raw, numeric)
})

test('unità "s" e "sec" riconosciute senza badare a spazi e maiuscole', () => {
  assert.equal(isSecondsTime(seconds), true)
  assert.equal(isSecondsTime({ dataType: 1, unit: ' S ' }), true)
  assert.equal(isSecondsTime({ dataType: 1, unit: ' Sec ' }), true)
  assert.equal(isSecondsTime(millis), false)
  assert.equal(isSecondsTime({ dataType: 0, unit: 's' }), false)
})
