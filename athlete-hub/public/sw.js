/* eslint-disable no-restricted-globals -- in un service worker `self` è lo scope globale */
/**
 * Service worker di rimozione.
 *
 * Il vecchio service worker metteva in cache HTML e risposte API: dopo un nuovo
 * deploy serviva pagine che puntavano a file /_nuxt/ non più esistenti (pagina 404)
 * e dati del profilo non aggiornati. Questa versione svuota tutte le cache,
 * si disinstalla e ricarica le schede aperte. Non intercetta nessuna richiesta.
 */
self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.map(k => caches.delete(k)))
    await self.registration.unregister()
    const clients = await self.clients.matchAll({ type: 'window' })
    clients.forEach(client => client.navigate(client.url))
  })())
})
