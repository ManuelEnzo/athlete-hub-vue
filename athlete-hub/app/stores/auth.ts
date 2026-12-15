import type { UserProfileResponse } from '~/types/api'
import { defineStore } from 'pinia'
import { authApi } from '~/api/auth'
import { useErrorHandler } from '~/composables/useErrorHandler'

export const useAuthStore = defineStore('auth', () => {
  // I token JWT stanno in cookie HttpOnly impostati dal backend: il JavaScript non li vede.
  // Qui teniamo solo un flag (non segreto) che dice se la sessione è attiva, usato da
  // middleware e UI. Se il backend risponde 401 e il refresh fallisce, il flag viene azzerato.
  const SESSION_MAX_AGE = 60 * 60 * 24 * 7 // come la durata del refresh token
  const sessionCookie = useCookie<string | null>('auth_session', {
    path: '/',
    sameSite: 'lax',
    secure: import.meta.env.PROD,
    maxAge: SESSION_MAX_AGE,
    // Senza decode esplicito Nuxt usa destr(), che trasforma "1" nel numero 1:
    // il confronto con '1' falliva appena il cookie veniva riletto (logout al primo cambio pagina).
    decode: value => decodeURIComponent(value),
    encode: value => encodeURIComponent(String(value)),
  })

  const isAuthenticated = computed(() => String(sessionCookie.value ?? '') === '1')

  const user = ref<UserProfileResponse | null>(null)

  const profileLoading = ref(false)

  async function fetchProfile() {
    if (!isAuthenticated.value || profileLoading.value)
      return

    profileLoading.value = true
    try {
      const response = await authApi.getProfile()
      if (response.data.isSuccess && response.data.value) {
        user.value = response.data.value
      }
    }
    catch {
      // Non-critical: profile is cosmetic. Silently ignore to avoid
      // spurious error toasts on slow/mobile connections.
      console.warn('[AuthStore] fetchProfile failed silently')
    }
    finally {
      profileLoading.value = false
    }
  }

  function markLoggedIn() {
    sessionCookie.value = '1'
    clearLegacyTokenCookies()
  }

  function clearSession() {
    sessionCookie.value = null
    clearLegacyTokenCookies()
  }

  // Le versioni precedenti salvavano i token in cookie leggibili da JS: li rimuoviamo
  function clearLegacyTokenCookies() {
    useCookie('auth_token', { path: '/' }).value = null
    useCookie('refresh_token', { path: '/' }).value = null
  }

  async function logout() {
    let shouldNavigate = false

    try {
      if (isAuthenticated.value) {
        await authApi.logout()
      }
      shouldNavigate = true
    }
    catch (error) {
      const handler = useErrorHandler({ component: 'AuthStore' })
      handler.handleError(error instanceof Error ? error : new Error(String(error)))
      shouldNavigate = true
    }
    finally {
      clearSession()
      user.value = null

      // Remove only auth-related localStorage keys
      try {
        if (import.meta.client) {
          localStorage.removeItem('auth_token')
          localStorage.removeItem('refresh_token')
        }
      }
      catch {
        // ignore storage errors
      }
    }

    if (shouldNavigate) {
      return navigateTo('/login')
    }
  }

  return {
    isAuthenticated,
    user,
    fetchProfile,
    markLoggedIn,
    clearSession,
    logout,
  }
})
