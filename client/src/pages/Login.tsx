import { useState } from 'react'
import type { FormEvent } from 'react'
import { LoaderCircle, LogIn } from 'lucide-react'
import { Link } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import TextField from '../components/TextField'
import { useAuth } from '../context/auth-context'
import { getApiError } from '../services/api'

export default function Login() {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email, password) // GuestRoute redirects to the app once the user is set
    } catch (e) {
      setError(getApiError(e))
      setLoading(false)
    }
  }

  return <AuthLayout
    title="Welcome back"
    subtitle="Log in to see your dashboard and saved assessments."
    footer={<>
      <span>New to Wellnest? <Link to="/register" className="font-semibold text-emerald-700 hover:underline">Create an account</Link></span>
      <span className="mt-3 block text-xs text-slate-400">Administrator? <Link to="/admin/login" className="font-semibold text-slate-500 hover:underline">Sign in on the admin page</Link></span>
    </>}
  >
    <form onSubmit={submit} className="space-y-5">
      <TextField label="E-mail" type="email" value={email} onChange={setEmail} autoComplete="email" placeholder="you@example.com" />
      <TextField label="Password" type="password" value={password} onChange={setPassword} autoComplete="current-password" placeholder="Your password" />
      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading ? <><LoaderCircle className="animate-spin" size={17} /> Logging in…</> : <><LogIn size={17} /> Log in</>}
      </button>
    </form>
  </AuthLayout>
}
