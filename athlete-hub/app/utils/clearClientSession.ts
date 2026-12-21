import { requestCache } from '~/api/cache'
import { throttler } from '~/api/throttle'

/**
 * Toglie dal browser i dati dell'utente che esce (cache delle richieste e storage),
 * così chi accede dopo non li vede. Resta solo la lingua scelta.
 * Non importa né store né client axios: la usano entrambi, senza cicli.
 */
export function clearClientSession(): void {
  requestCache.clear()
  throttler.reset()

  if (!import.meta.client)
    return

  // Uno storage non accessibile non deve impedire il logout
  try {
    sessionStorage.clear()
  }
  catch {
    // ignore
  }
  try {
    Object.keys(localStorage)
      .filter(key => key !== 'lang')
      .forEach(key => localStorage.removeItem(key))
  }
  catch {
    // ignore
  }
}
