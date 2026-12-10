import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { LoaderCircle, UserPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import TextField from '../components/TextField'
import { useAuth } from '../context/auth-context'
import { fetchPublicSettings, getApiError } from '../services/api'

export default function Register() {
  const { register } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [closed, setClosed] = useState(false)

  // the administrator can close registration in the admin settings
  useEffect(() => {
    let alive = true
    fetchPublicSettings()
      .then(s => { if (alive) setClosed(!s.registrationOpen) })
      .catch(() => { /* if the API is offline the form shows its own error */ })
    return () => { alive = false }
  }, [])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    if (name.trim().length < 2) return setError('Please enter your name (at least 2 characters).')
    if (password.length < 8) return setError('Password must be at least 8 characters.')
    if (password !== confirm) return setError('The two passwords do not match.')
    setLoading(true)
    try {
      await register(name.trim(), email.trim(), password) // GuestRoute redirects to the app once the user is set
    } catch (e) {
      setError(getApiError(e))
      setLoading(false)
    }
  }

  if (closed) return <AuthLayout
    title="Registration is closed"
    subtitle="New accounts cannot be created at the moment. Please contact the administrator."
    footer={<>Already have an account? <Link to="/login" className="font-semibold text-emerald-700 hover:underline">Log in</Link></>}
  >
    <p className="text-sm leading-6 text-slate-600">If you already have an account you can still log in. Come back later or ask the administrator to create an account for you.</p>
  </AuthLayout>

  return <AuthLayout
    title="Create your account"
    subtitle="Register to start tracking your BMI and wellness progress."
    footer={<>Already have an account? <Link to="/login" className="font-semibold text-emerald-700 hover:underline">Log in</Link></>}
  >
    <form onSubmit={submit} className="space-y-5">
      <TextField label="Full name" value={name} onChange={setName} autoComplete="name" placeholder="Your name" />
      <TextField label="E-mail" type="email" value={email} onChange={setEmail} autoComplete="email" placeholder="you@example.com" />
      <TextField label="Password" type="password" value={password} onChange={setPassword} autoComplete="new-password" placeholder="At least 8 characters" />
      <TextField label="Confirm password" type="password" value={confirm} onChange={setConfirm} autoComplete="new-password" placeholder="Repeat your password" />
      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading ? <><LoaderCircle className="animate-spin" size={17} /> Creating account…</> : <><UserPlus size={17} /> Create account</>}
      </button>
    </form>
  </AuthLayout>
}
