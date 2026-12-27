/**
 * Un caricamento fallito si può ritentare solo se non c'è risposta (rete, timeout) o il server
 * risponde 5xx o 429. Con ogni altro stato (es. link troncato) riprovare non cambia nulla.
 */
export function canRetryLoad(error: unknown): boolean {
  const { response } = (error ?? {}) as { response?: { status?: number } }
  const status = response?.status
  return !status || status >= 500 || status === 429
}
