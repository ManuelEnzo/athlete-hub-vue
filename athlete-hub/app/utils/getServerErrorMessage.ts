/**
 * Messaggio scritto dal server in una risposta di errore ({ error: { message } }), sia sull'errore
 * axios (`response.data`) sia su quello incapsulato dal plugin (`payload`);
 * undefined se non c'è. Per un errore di rete: undefined con client-optimized, mentre sul client
 * del plugin (api/client) è il messaggio generico che il plugin mette in `payload`.
 */
export function getServerErrorMessage(error: unknown): string | undefined {
  const { response, payload } = (error ?? {}) as {
    response?: { data?: { error?: { message?: string } } }
    payload?: { error?: { message?: string } }
  }
  return response?.data?.error?.message ?? payload?.error?.message
}
