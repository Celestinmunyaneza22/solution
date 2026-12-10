import axios from 'axios'
import { API_URL } from './api'
import type {
  AdminStats, AdminUser, AdminUserDetail, AuditEntry, Post, PostInput, SiteSettings, User, UserList,
} from '../types'

/**
 * The administrator has a completely separate session from normal users:
 * its own token, its own login endpoint (/admin/login) and its own storage key.
 */
const ADMIN_TOKEN_KEY = 'wellnest-admin-token'

export function getAdminToken(): string | null {
  try { return localStorage.getItem(ADMIN_TOKEN_KEY) } catch { return null }
}
export function setAdminToken(token: string) {
  try { localStorage.setItem(ADMIN_TOKEN_KEY, token) } catch { /* storage unavailable */ }
}
export function clearAdminToken() {
  try { localStorage.removeItem(ADMIN_TOKEN_KEY) } catch { /* storage unavailable */ }
}

const adminClient = axios.create({
  baseURL: API_URL,
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
})

adminClient.interceptors.request.use(config => {
  const token = getAdminToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

let unauthorizedHandler: (() => void) | null = null
export function onAdminUnauthorized(handler: (() => void) | null) { unauthorizedHandler = handler }

adminClient.interceptors.response.use(
  response => response,
  error => {
    if (axios.isAxiosError(error) && error.response?.status === 401 && !(error.config?.url ?? '').startsWith('/admin/login')) {
      clearAdminToken()
      unauthorizedHandler?.()
    }
    return Promise.reject(error)
  },
)

// ---------------------------------------------------------------- session
export async function adminLogin(email: string, password: string) {
  const response = await adminClient.post<{ token: string; user: User }>('/admin/login', { email, password })
  return response.data
}

export async function adminMe() {
  const response = await adminClient.get<{ user: User }>('/admin/me')
  return response.data.user
}

export async function adminLogout() {
  await adminClient.post('/admin/logout')
}

// ---------------------------------------------------------------- statistics
export async function fetchAdminStats() {
  const response = await adminClient.get<AdminStats>('/admin/stats')
  return response.data
}

// ---------------------------------------------------------------- users
export interface UserQuery {
  search?: string
  role?: '' | 'user' | 'admin'
  status?: '' | 'active' | 'disabled'
  page?: number
}

export async function listUsers(query: UserQuery) {
  const response = await adminClient.get<UserList>('/admin/users', { params: { ...query, limit: 15 } })
  return response.data
}

export interface UserCreateInput {
  name: string
  email: string
  password: string
  role: 'user' | 'admin'
}

export async function createUser(data: UserCreateInput) {
  const response = await adminClient.post<AdminUser>('/admin/users', data)
  return response.data
}

export async function fetchUser(id: string) {
  const response = await adminClient.get<AdminUserDetail>(`/admin/users/${id}`)
  return response.data
}

export interface UserUpdateInput {
  name?: string
  email?: string
  role?: 'user' | 'admin'
  disabled?: boolean
  password?: string
}

export async function updateUser(id: string, data: UserUpdateInput) {
  const response = await adminClient.put<AdminUser>(`/admin/users/${id}`, data)
  return response.data
}

export async function signOutUser(id: string) {
  await adminClient.post(`/admin/users/${id}/sign-out`)
}

export async function deleteUser(id: string) {
  await adminClient.delete(`/admin/users/${id}`)
}

export async function clearUserAssessments(id: string) {
  await adminClient.delete(`/admin/users/${id}/assessments`)
}

export async function deleteAssessment(id: string) {
  await adminClient.delete(`/admin/assessments/${id}`)
}

// ---------------------------------------------------------------- posts
export async function fetchAdminPosts() {
  const response = await adminClient.get<Post[]>('/admin/posts')
  return response.data
}

export async function fetchAdminPost(id: string) {
  const response = await adminClient.get<Post>(`/admin/posts/${id}`)
  return response.data
}

export async function saveAdminPost(id: string | null, data: PostInput) {
  const response = id
    ? await adminClient.put<Post>(`/admin/posts/${id}`, data)
    : await adminClient.post<Post>('/admin/posts', data)
  return response.data
}

export async function deleteAdminPost(id: string) {
  await adminClient.delete(`/admin/posts/${id}`)
}

export async function uploadPicture(file: File) {
  const form = new FormData()
  form.append('file', file)
  const response = await adminClient.post<{ url: string }>('/admin/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60000,
  })
  return response.data.url
}

// ---------------------------------------------------------------- activity log and settings
export async function fetchActivity() {
  const response = await adminClient.get<AuditEntry[]>('/admin/activity', { params: { limit: 150 } })
  return response.data
}

export async function fetchAdminSettings() {
  const response = await adminClient.get<SiteSettings>('/admin/settings')
  return response.data
}

export async function saveAdminSettings(data: SiteSettings) {
  const response = await adminClient.put<SiteSettings>('/admin/settings', data)
  return response.data
}
