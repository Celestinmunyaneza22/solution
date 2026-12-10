import { useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowLeft, LoaderCircle, UserPlus } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import TextField from '../../components/TextField'
import { createUser } from '../../services/adminApi'
import { getApiError } from '../../services/api'

export default function AdminUserCreate() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'user' | 'admin'>('user')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    if (password.length < 8) return setError('The password must be at least 8 characters.')
    setBusy(true)
    try {
      const user = await createUser({ name: name.trim(), email: email.trim(), password, role })
      navigate(`/admin/users/${user.id}`)
    } catch (e) { setError(getApiError(e)); setBusy(false) }
  }

  return <div className="mx-auto max-w-xl">
    <Link to="/admin/users" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:underline"><ArrowLeft size={16} /> Back to users</Link>
    <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900">New user<span className="text-emerald-500">.</span></h1>
    <form onSubmit={submit} className="surface-card mt-6 space-y-5">
      <TextField label="Full name" value={name} onChange={setName} autoComplete="off" />
      <TextField label="E-mail" type="email" value={email} onChange={setEmail} autoComplete="off" />
      <TextField label="Password (at least 8 characters)" type="password" value={password} onChange={setPassword} autoComplete="new-password" />
      <div>
        <span className="text-sm font-semibold text-slate-700">Role</span>
        <div className="mt-2 flex flex-wrap gap-2">
          {(['user', 'admin'] as const).map(r => (
            <button key={r} type="button" onClick={() => setRole(r)} aria-pressed={role === r} className={`rounded-xl border px-4 py-2.5 text-sm font-semibold ${role === r ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-200 bg-white text-slate-600'}`}>{r === 'admin' ? 'Administrator' : 'User'}</button>
          ))}
        </div>
        {role === 'admin' && <p className="mt-2 text-xs text-amber-700">Administrators sign in on the admin page and have full control of the system.</p>}
      </div>
      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      <button type="submit" disabled={busy} className="btn-primary">{busy ? <><LoaderCircle className="animate-spin" size={16} /> Creating…</> : <><UserPlus size={16} /> Create account</>}</button>
    </form>
  </div>
}
