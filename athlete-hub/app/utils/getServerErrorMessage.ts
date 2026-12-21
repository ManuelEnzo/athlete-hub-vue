/**
 * Messaggio scritto dal server in una risposta di errore axios ({ error: { message } }),
 * oppure undefined se non c'è (es. errore di rete).
 */
export function getServerErrorMessage(error: unknown): string | undefined {
  const { response } = (error ?? {}) as { response?: { data?: { error?: { message?: string } } } }
  return response?.data?.error?.message
}
