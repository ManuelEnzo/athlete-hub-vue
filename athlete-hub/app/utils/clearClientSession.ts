import { requestCache } from '~/api/cache'
import { throttler } from '~/api/throttle'

// Preferenze del dispositivo, non dati dell'utente
const KEPT_KEYS = ['lang', 'nuxt-color-mode']

/**
 * Toglie dal browser i dati dell'utente che esce (cache delle richieste e storage),
 * così chi accede dopo non li vede. Restano solo lingua e tema.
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
      .filter(key => !KEPT_KEYS.includes(key))
      .forEach(key => localStorage.removeItem(key))
  }
  catch {
    // ignore
  }
}
