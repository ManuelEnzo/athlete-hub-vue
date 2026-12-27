import assert from 'node:assert/strict'
// I test girano con node:test (nessuna dipendenza in più), non con vitest
// eslint-disable-next-line test/no-import-node-test
import { test } from 'node:test'
import { getServerErrorCode } from '../app/utils/getServerErrorCode.ts'

test('legge il codice in response.data.error.code (errore axios)', () => {
  assert.equal(getServerErrorCode({ response: { data: { error: { code: 'EVENT_HAS_RPE' } } } }), 'EVENT_HAS_RPE')
})

test('legge il codice in payload.error.code (errore incapsulato dal plugin)', () => {
  assert.equal(getServerErrorCode({ payload: { error: { code: 'EVENT_LOCKED' } } }), 'EVENT_LOCKED')
})

test('risposta senza corpo: nessun codice', () => {
  assert.equal(getServerErrorCode({ response: { status: 500 } }), undefined)
  assert.equal(getServerErrorCode({ response: { status: 500, data: '' } }), undefined)
})

test('errore di rete o valore assente: nessun codice', () => {
  assert.equal(getServerErrorCode(new Error('Network Error')), undefined)
  assert.equal(getServerErrorCode(undefined), undefined)
  assert.equal(getServerErrorCode(null), undefined)
})
