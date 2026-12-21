import type { UserProfileResponse } from '~/types/api'
import { defineStore } from 'pinia'
import { authApi } from '~/api/auth'
import { clearClientSession } from '~/utils/clearClientSession'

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

  const isAuthenticated = computed(() => String(sessionCookie.value ?? '').startsWith('1'))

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

  // Impostati quando si sta uscendo; non tornano indietro perché la pagina viene ricaricata
  let loggingOut = false
  let leaving = false

  function markLoggedIn() {
    // Un refresh del token arrivato dopo il logout non deve riattivare la sessione
    if (leaving)
      return
    // Il valore cambia ogni volta: Nuxt non riscrive un cookie uguale, e il flag
    // scadrebbe 7 giorni dopo il login anche per chi sta usando l'app
    sessionCookie.value = `1.${Date.now()}`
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

  // Unica uscita dalla sessione: vale la prima chiamata, così i redirect non si sovrappongono
  function leaveSession(url = '/login') {
    if (leaving)
      return
    leaving = true
    clearSession()
    user.value = null
    clearClientSession()
    // Ricarica completa: azzera store e polling rimasti in memoria
    if (import.meta.client) {
      window.location.replace(url)
    }
  }

  // Sessione finita altrove (logout in un'altra scheda, cookie scaduto): anche qui
  // si cancellano i dati e si ricarica. Durante logout() aspettiamo la risposta dell'API.
  if (import.meta.client) {
    watch(isAuthenticated, (now, before) => {
      if (before && !now && !loggingOut)
        leaveSession()
    })
    // Tasto Indietro dopo l'uscita: il browser può ripristinare la pagina com'era, dati compresi
    window.addEventListener('pageshow', (event) => {
      if (event.persisted && leaving)
        window.location.replace('/login')
    })
  }

  async function logout() {
    if (loggingOut)
      return
    loggingOut = true

    try {
      if (isAuthenticated.value) {
        await authApi.logout()
      }
    }
    catch {
      // Si esce comunque: la pagina viene ricaricata, un avviso non si vedrebbe
      console.warn('[AuthStore] logout API failed')
    }
    finally {
      leaveSession()
    }

    if (import.meta.server) {
      return navigateTo('/login')
    }
  }

  return {
    isAuthenticated,
    user,
    fetchProfile,
    markLoggedIn,
    leaveSession,
    logout,
  }
})
