/**
 * Codice scritto dal server in una risposta di errore ({ error: { code } }), sia sull'errore axios
 * (`response.data`) sia su quello incapsulato dal plugin (`payload`); undefined se non c'è.
 */
export function getServerErrorCode(error: unknown): string | undefined {
  const { response, payload } = (error ?? {}) as {
    response?: { data?: { error?: { code?: string } } }
    payload?: { error?: { code?: string } }
  }
  return response?.data?.error?.code ?? payload?.error?.code
}
