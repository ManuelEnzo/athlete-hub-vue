import assert from 'node:assert/strict'
// I test girano con node:test (nessuna dipendenza in più), non con vitest
// eslint-disable-next-line test/no-import-node-test
import { test } from 'node:test'
import { getServerErrorMessage } from '../app/utils/getServerErrorMessage.ts'

test('legge il messaggio in response.data.error.message (errore axios)', () => {
  assert.equal(getServerErrorMessage({ response: { data: { error: { message: 'Link scaduto' } } } }), 'Link scaduto')
})

test('legge il messaggio in payload.error.message (errore incapsulato dal plugin)', () => {
  assert.equal(getServerErrorMessage({ payload: { error: { message: 'Link scaduto' } } }), 'Link scaduto')
})

test('risposta senza corpo o errore di rete: nessun messaggio', () => {
  assert.equal(getServerErrorMessage({ response: { status: 500, data: '' } }), undefined)
  assert.equal(getServerErrorMessage(new Error('Network Error')), undefined)
  assert.equal(getServerErrorMessage(undefined), undefined)
})
