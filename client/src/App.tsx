import { useCallback, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AuthProvider from './context/AuthProvider'
import AdminProvider from './context/AdminProvider'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import GuestRoute from './components/GuestRoute'
import Dashboard from './pages/Dashboard'
import Assessment from './pages/Assessment'
import History from './pages/History'
import Insights from './pages/Insights'
import Nutrition from './pages/Nutrition'
import Activity from './pages/Activity'
import Profile from './pages/Profile'
import Learn from './pages/Learn'
import PostDetail from './pages/PostDetail'
import AdminGuard from './components/AdminGuard'
import AdminLayout from './components/AdminLayout'
import VisitTracker from './components/VisitTracker'
import AdminLogin from './pages/admin/AdminLogin'
import AdminUsers from './pages/admin/AdminUsers'
import AdminUserCreate from './pages/admin/AdminUserCreate'
import AdminUserDetailPage from './pages/admin/AdminUserDetail'
import AdminActivity from './pages/admin/AdminActivity'
import AdminSettings from './pages/admin/AdminSettings'
import PostPreview from './pages/admin/PostPreview'
import AdminOverview from './pages/admin/AdminOverview'
import AdminPosts from './pages/admin/AdminPosts'
import PostEditor from './pages/admin/PostEditor'
import Login from './pages/Login'
import Register from './pages/Register'
import { clearAssessments, createAssessment, fetchAssessments } from './services/assessmentService'
import { getApiHealth } from './services/api'
import type { Assessment as AssessmentType, NewAssessment } from './types'

/** Everything a logged-in user sees. It is mounted only after login, so state never leaks between accounts. */
function Workspace() {
  const [history, setHistory] = useState<AssessmentType[]>([])
  const [apiOnline, setApiOnline] = useState<boolean | null>(null)
  const [dbOnline, setDbOnline] = useState<boolean | null>(null)

  useEffect(() => {
    let alive = true
    fetchAssessments()
      .then(items => { if (alive) setHistory(items) })
      .catch(() => { /* a 401 is handled globally; other errors leave the list empty */ })
    return () => { alive = false }
  }, [])

  useEffect(() => {
    let alive = true
    const check = async () => {
      try {
        const health = await getApiHealth()
        if (alive) { setApiOnline(true); setDbOnline(health.database ? health.database === 'connected' : null) }
      } catch {
        if (alive) { setApiOnline(false); setDbOnline(null) }
      }
    }
    void check()
    const interval = window.setInterval(check, 30000)
    return () => { alive = false; window.clearInterval(interval) }
  }, [])

  const addAssessment = useCallback(async (item: NewAssessment) => {
    const saved = await createAssessment(item)
    setHistory(prev => [saved, ...prev].slice(0, 100))
  }, [])

  const clearHistory = async () => {
    try {
      await clearAssessments()
      setHistory([])
    } catch {
      window.alert('Could not clear your history. Please try again.')
    }
  }

  return <Routes>
    <Route element={<Layout online={apiOnline} dbOnline={dbOnline} />}>
      <Route index element={<Dashboard history={history} />} />
      <Route path="assessment" element={<Assessment onSave={addAssessment} onApiSuccess={() => setApiOnline(true)} />} />
      <Route path="history" element={<History history={history} onClear={clearHistory} />} />
      <Route path="insights" element={<Insights />} />
      <Route path="nutrition" element={<Nutrition />} />
      <Route path="activity" element={<Activity />} />
      <Route path="profile" element={<Profile assessmentCount={history.length} dbOnline={dbOnline} />} />
      <Route path="learn" element={<Learn />} />
      <Route path="learn/:id" element={<PostDetail />} />
      <Route path="*" element={<Dashboard history={history} />} />
    </Route>
  </Routes>
}

/** The normal user app: login, register and the health workspace. */
function UserApp() {
  return <AuthProvider>
    <VisitTracker />
    <Routes>
      <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
      <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
      <Route path="/*" element={<ProtectedRoute><Workspace /></ProtectedRoute>} />
    </Routes>
  </AuthProvider>
}

/** The administrator area (/admin/...): its own login, its own session and its own layout. */
function AdminApp() {
  return <AdminProvider>
    <Routes>
      <Route path="login" element={<AdminLogin />} />
      <Route element={<AdminGuard />}>
        <Route element={<AdminLayout />}>
          <Route index element={<AdminOverview />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="users/new" element={<AdminUserCreate />} />
          <Route path="users/:id" element={<AdminUserDetailPage />} />
          <Route path="posts" element={<AdminPosts />} />
          <Route path="posts/new" element={<PostEditor />} />
          <Route path="posts/:id" element={<PostEditor />} />
          <Route path="posts/:id/preview" element={<PostPreview />} />
          <Route path="activity" element={<AdminActivity />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Route>
    </Routes>
  </AdminProvider>
}

export default function App() {
  return <BrowserRouter>
    <Routes>
      <Route path="/admin/*" element={<AdminApp />} />
      <Route path="/*" element={<UserApp />} />
    </Routes>
  </BrowserRouter>
}
