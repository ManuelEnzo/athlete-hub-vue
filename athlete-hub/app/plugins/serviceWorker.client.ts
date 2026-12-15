/**
 * Rimuove eventuali service worker registrati in passato e le loro cache.
 * L'app non usa più un service worker: serviva HTML e API vecchie dalla cache
 * dopo i deploy. public/sw.js resta come worker che si auto-disinstalla, per i
 * browser che hanno ancora la vecchia registrazione.
 */
export default defineNuxtPlugin(async () => {
  if (import.meta.dev || typeof window === 'undefined' || !('serviceWorker' in navigator))
    return

  try {
    const registrations = await navigator.serviceWorker.getRegistrations()
    await Promise.all(registrations.map(r => r.unregister()))
    if ('caches' in window) {
      const keys = await caches.keys()
      await Promise.all(keys.filter(k => k.startsWith('athlete-hub')).map(k => caches.delete(k)))
    }
  }
  catch (error) {
    console.error('[SW] Rimozione non riuscita:', error)
  }
})
