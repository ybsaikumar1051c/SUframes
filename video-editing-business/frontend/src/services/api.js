import axios from 'axios'

export const TOKEN_KEY = 'vea_admin_token'
export const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')

export const api = axios.create({ baseURL: API_BASE, timeout: 30000 })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token && config.url?.startsWith('/admin')) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || ''
    const isAuthCall = /\/admin\/(login|forgot-password|reset-password)/.test(url)
    if (err.response?.status === 401 && url.startsWith('/admin') && !isAuthCall) {
      localStorage.removeItem(TOKEN_KEY)
      if (!window.location.pathname.startsWith('/admin/login')) {
        window.location.assign('/admin/login?expired=1')
      }
    }
    return Promise.reject(err)
  },
)

/** Human-readable message from an axios error / FastAPI-or-Hono style {detail} body. */
export function getErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  const d = err?.response?.data?.detail
  if (typeof d === 'string') return d
  if (Array.isArray(d) && d.length) return d[0]?.msg || fallback
  if (err?.code === 'ECONNABORTED') return 'Request timed out. Please check your connection.'
  if (!err?.response) return 'Unable to reach the server. Please check your connection.'
  return fallback
}

export default api
