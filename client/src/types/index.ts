export type BmiCategory = 'Underweight' | 'Healthy' | 'Overweight' | 'Obese'

export interface PredictionPayload {
  weight: number
  height: number // FastAPI expects metres, not centimetres.
  age: number
  calories: number
  exercise: number
  sleep: number
  stress: number
}

export interface PredictionResponse {
  bmi: number
  current_category: BmiCategory
  future_bmi: number
  risk_category: BmiCategory
  prediction_horizon: string
  disclaimer: string
}

export interface Assessment {
  id: string
  date: string
  bmi: number
  category: BmiCategory
  predicted?: number
  predictedCategory?: BmiCategory
  source: 'calculated' | 'ml'
}

/** What the client sends when saving; the server adds the id and the date. */
export type NewAssessment = Omit<Assessment, 'id' | 'date'>

export interface HealthResponse {
  status: string
  service: string
  model_loaded: boolean
  database?: 'connected' | 'unavailable'
}

export interface User {
  id: string
  name: string
  email: string
  role: 'user' | 'admin'
  createdAt: string
}

export interface AuthResponse {
  token: string
  user: User
}

export type PostCategory = 'exercise' | 'sport' | 'nutrition'

export interface PostLink {
  label: string
  url: string
}

export interface Post {
  id: string
  title: string
  category: PostCategory
  excerpt: string
  content: string
  coverImage: string
  images: string[]
  videos: string[]
  links: PostLink[]
  published: boolean
  views: number
  createdAt: string
  updatedAt: string
}

export type PostInput = Omit<Post, 'id' | 'views' | 'createdAt' | 'updatedAt'>

export interface DayStat {
  day: string
  visits: number
  unique: number
}

export interface NamedCount {
  name: string
  count: number
}

export interface AdminStats {
  totals: {
    visits: number
    uniqueVisitors: number
    today: number
    last7Visits: number
    last7Unique: number
    last30Visits: number
    last30Unique: number
    users: number
    newUsers7: number
    assessments: number
    posts: number
    publishedPosts: number
    postViews: number
  }
  series: DayStat[]
  devices: Record<string, number>
  referrers: NamedCount[]
  direct: number
  pages: NamedCount[]
  recentUsers: { name: string; email: string; createdAt: string }[]
  topPosts: { id: string; title: string; category: PostCategory; views: number; published: boolean }[]
  timezone: string
}

export interface AdminUser extends User {
  disabled: boolean
  lastLoginAt: string | null
  assessmentCount: number
}

export interface AdminUserDetail extends AdminUser {
  assessments: Assessment[]
}

export interface UserList {
  items: AdminUser[]
  total: number
  page: number
  pages: number
}

export interface AuditEntry {
  id: string
  at: string
  admin: string
  action: string
  target: string
  details: string
}

export interface SiteSettings {
  registrationOpen: boolean
}
