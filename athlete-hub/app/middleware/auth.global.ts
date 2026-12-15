export default defineNuxtRouteMiddleware((to) => {
  // Flag di sessione (il token vero è in un cookie HttpOnly che il JS non può leggere)
  const token = useCookie('auth_session').value === '1'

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
