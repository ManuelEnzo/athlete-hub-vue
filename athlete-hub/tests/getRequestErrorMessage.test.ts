import assert from 'node:assert/strict'
// I test girano con node:test (nessuna dipendenza in più), non con vitest
// eslint-disable-next-line test/no-import-node-test
import { test } from 'node:test'
import { getRequestErrorMessage } from '../app/utils/getServerErrorMessage.ts'

test('il messaggio del server ha la precedenza', () => {
  const error = Object.assign(new Error('Request failed'), { isAxiosError: true, response: { data: { error: { message: 'Evento bloccato' } } } })
  assert.equal(getRequestErrorMessage(error), 'Evento bloccato')
})

test('errore del client (troppe richieste): il suo testo', () => {
  assert.equal(getRequestErrorMessage(new Error('Troppe richieste. Attendere...')), 'Troppe richieste. Attendere...')
})

test('testi tecnici (axios, errori di programmazione): nessun messaggio', () => {
  assert.equal(getRequestErrorMessage(Object.assign(new Error('Network Error'), { isAxiosError: true })), undefined)
  assert.equal(getRequestErrorMessage(new TypeError('x is undefined')), undefined)
  assert.equal(getRequestErrorMessage(undefined), undefined)
})
