import assert from 'node:assert/strict'
// I test girano con node:test (nessuna dipendenza in più), non con vitest
// eslint-disable-next-line test/no-import-node-test
import { test } from 'node:test'
import { canRetryLoad } from '../app/utils/canRetryLoad.ts'

test('nessuna risposta (rete, timeout, troppe richieste lato client): si riprova', () => {
  assert.equal(canRetryLoad(new Error('Network Error')), true)
})

test('500 e 429: si riprova', () => {
  assert.equal(canRetryLoad({ response: { status: 500 } }), true)
  assert.equal(canRetryLoad({ response: { status: 429 } }), true)
})

test('400 senza codice (es. link troncato): non si riprova', () => {
  assert.equal(canRetryLoad({ response: { status: 400, data: { title: 'Bad Request' } } }), false)
})

test('400 con TOKEN_EXPIRED: non si riprova', () => {
  assert.equal(canRetryLoad({ response: { status: 400, data: { error: { code: 'TOKEN_EXPIRED' } } } }), false)
})
