import axios from 'axios'
import config from '@/config'

const api = axios.create({
  baseURL: config.apiEndpoint,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
  timeout: 15000,
})

// L'autenticazione viaggia nel cookie HttpOnly (withCredentials), nessun header Authorization da JS

api.interceptors.response.use(res => res, (err) => {
  // Preserve original behavior but ensure rejected reason is an Error
  const error = err instanceof Error ? err : new Error(String(err))
  return Promise.reject(error)
})

export default api
