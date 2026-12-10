import { useState } from 'react'
import type { FormEvent } from 'react'
import { LoaderCircle, LogIn, ShieldCheck } from 'lucide-react'
import { Navigate, useLocation } from 'react-router-dom'
import TextField from '../../components/TextField'
import { useAdmin } from '../../context/admin-context'
import { getApiError } from '../../services/api'

export default function AdminLogin() {
  const { admin, loading, login } = useAdmin()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (!loading && admin) {
    const from = (location.state as { from?: string } | null)?.from
    return <Navigate to={from && from.startsWith('/admin') && from !== '/admin/login' ? from : '/admin'} replace />
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(''); setBusy(true)
    try { await login(email, password) } catch (e) { setError(getApiError(e)); setBusy(false) }
  }

  return <div className="flex min-h-screen items-center justify-center bg-slate-900 px-5 py-10">
    <div className="w-full max-w-md">
      <div className="mb-8 flex items-center gap-3 text-white">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500"><ShieldCheck size={24} /></span>
        <div><p className="font-display text-2xl font-extrabold tracking-tight">Celestin</p><p className="text-[10px] font-bold tracking-[.22em] text-emerald-300">ADMINISTRATION</p></div>
      </div>
      <div className="rounded-3xl bg-white p-7 shadow-2xl sm:p-8">
        <h1 className="font-display text-2xl font-extrabold text-slate-900">Administrator login</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">This page is only for the administrator. Normal users sign in on the main login page.</p>
        <form onSubmit={submit} className="mt-6 space-y-5">
          <TextField label="Administrator e-mail" type="email" value={email} onChange={setEmail} autoComplete="username" placeholder="admin@example.com" />
          <TextField label="Password" type="password" value={password} onChange={setPassword} autoComplete="current-password" placeholder="Your admin password" />
          {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? <><LoaderCircle className="animate-spin" size={17} /> Checking…</> : <><LogIn size={17} /> Sign in as administrator</>}
          </button>
        </form>
      </div>
      <p className="mt-6 text-center text-sm text-slate-400"><a href="/login" className="font-semibold text-emerald-300 hover:underline">Back to the user login</a></p>
    </div>
  </div>
}
