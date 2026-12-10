import axios from 'axios'
import type { AuthResponse, HealthResponse, Post, PostCategory, PredictionPayload, PredictionResponse, User } from '../types'

export const API_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

const TOKEN_KEY = 'wellnest-token'

export function getToken(): string | null {
  try { return localStorage.getItem(TOKEN_KEY) } catch { return null }
}
export function setToken(token: string) {
  try { localStorage.setItem(TOKEN_KEY, token) } catch { /* storage unavailable */ }
}
export function clearToken() {
  try { localStorage.removeItem(TOKEN_KEY) } catch { /* storage unavailable */ }
}

export const api = axios.create({
  baseURL: API_URL,
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use(config => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// When the server says the session is no longer valid, drop the token and tell the app.
let unauthorizedHandler: (() => void) | null = null
export function onUnauthorized(handler: (() => void) | null) { unauthorizedHandler = handler }

api.interceptors.response.use(
  response => response,
  error => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const url = error.config?.url ?? ''
      if (!url.startsWith('/auth/login') && !url.startsWith('/auth/register')) {
        clearToken()
        unauthorizedHandler?.()
      }
    }
    return Promise.reject(error)
  },
)

export async function getApiHealth() {
  const response = await api.get<HealthResponse>('/health')
  return response.data
}

export async function requestPrediction(payload: PredictionPayload) {
  const response = await api.post<PredictionResponse>('/predict', payload)
  return response.data
}

export async function registerUser(name: string, email: string, password: string) {
  const response = await api.post<AuthResponse>('/auth/register', { name, email, password })
  return response.data
}

export async function loginUser(email: string, password: string) {
  const response = await api.post<AuthResponse>('/auth/login', { email, password })
  return response.data
}

export async function fetchMe() {
  const response = await api.get<{ user: User; assessmentCount: number }>('/auth/me')
  return response.data
}

export async function logoutUser() {
  await api.post('/auth/logout')
}

/** Pictures uploaded by the admin are stored by the API as "/media/<id>"; this makes them loadable. */
export function mediaUrl(path: string): string {
  return path.startsWith('/media/') ? `${API_URL}${path}` : path
}

// ---------------------------------------------------------------- visitors
const VISITOR_KEY = 'wellnest-visitor-id'
const VISIT_SENT_KEY = 'wellnest-visit-sent'

function visitorId(): string {
  try {
    let id = localStorage.getItem(VISITOR_KEY)
    if (!id || !/^[A-Za-z0-9-]{8,64}$/.test(id)) {
      id = typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
      localStorage.setItem(VISITOR_KEY, id)
    }
    return id
  } catch {
    return `anon-${Math.random().toString(36).slice(2, 14)}`
  }
}

/** Counts this browser session once. Sends a random anonymous id: no name, e-mail or IP address. */
export async function trackVisit(path: string) {
  try {
    if (sessionStorage.getItem(VISIT_SENT_KEY)) return
    sessionStorage.setItem(VISIT_SENT_KEY, '1')
  } catch { /* storage unavailable: still try to count */ }
  try {
    await api.post('/visits', { visitorId: visitorId(), path: path.slice(0, 200), referrer: document.referrer.slice(0, 500) })
  } catch { /* tracking must never disturb the visitor */ }
}

// ---------------------------------------------------------------- posts
export async function fetchPosts(category?: PostCategory) {
  const response = await api.get<Post[]>('/posts', { params: category ? { category } : undefined })
  return response.data
}

export async function fetchPost(id: string) {
  const response = await api.get<Post>(`/posts/${id}`)
  return response.data
}

export async function countPostView(id: string) {
  try { await api.post(`/posts/${id}/view`) } catch { /* not important */ }
}

// ---------------------------------------------------------------- site settings
export async function fetchPublicSettings() {
  const response = await api.get<{ registrationOpen: boolean }>('/settings')
  return response.data
}

export function getApiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail
    if (typeof detail === 'string') return detail
    if (Array.isArray(detail) && detail.length > 0) {
      // FastAPI validation errors: [{ loc, msg, type }]
      const first = detail[0] as { loc?: unknown[]; msg?: string }
      const field = Array.isArray(first.loc) ? String(first.loc[first.loc.length - 1]) : ''
      const message = (first.msg ?? 'Invalid value').replace(/^Value error, /, '')
      return field && field !== 'body' ? `${field.charAt(0).toUpperCase()}${field.slice(1)}: ${message}` : message
    }
    if (error.code === 'ECONNABORTED') return 'The API request timed out. Please try again.'
    if (!error.response) return `Cannot reach the backend at ${API_URL}. Make sure the FastAPI server is running.`
    return `API request failed (${error.response.status}).`
  }
  return error instanceof Error ? error.message : 'An unexpected error occurred.'
}
