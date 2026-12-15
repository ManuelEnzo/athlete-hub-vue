import { useAuthStore } from '~/stores/auth'

export default defineNuxtRouteMiddleware((to) => {
  // Flag di sessione (il token vero è in un cookie HttpOnly che il JS non può leggere).
  // Si legge dallo store e non con un nuovo useCookie: dopo il login il cookie viene
  // scritto in modo asincrono e una lettura immediata lo troverebbe ancora vuoto.
  const token = useAuthStore().isAuthenticated

  const requiresAuth = to.meta.auth !== false
  const guestOnly = to.meta.guestOnly === true

  // 🔒 Pagina protetta
  if (requiresAuth && !token) {
    return navigateTo('/login')
  }

  // 🚫 Login / Register se già loggato
  if (guestOnly && token) {
    return navigateTo('/')
  }
})
