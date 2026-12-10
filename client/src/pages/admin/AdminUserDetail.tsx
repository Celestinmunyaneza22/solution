import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowLeft, LoaderCircle, LogOut, Save, Trash2, UserCheck, UserX } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import CategoryBadge from '../../components/CategoryBadge'
import { useAdmin } from '../../context/admin-context'
import { formatDate } from '../../lib/postMeta'
import { clearUserAssessments, deleteAssessment, deleteUser, fetchUser, signOutUser, updateUser } from '../../services/adminApi'
import { getApiError } from '../../services/api'
import type { AdminUserDetail } from '../../types'

const field = 'mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 disabled:opacity-60'

export default function AdminUserDetailPage() {
  const { id = '' } = useParams()
  const { admin } = useAdmin()
  const navigate = useNavigate()
  const [user, setUser] = useState<AdminUserDetail | null>(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<'user' | 'admin'>('user')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const apply = (u: AdminUserDetail) => { setUser(u); setName(u.name); setEmail(u.email); setRole(u.role); setPassword('') }

  useEffect(() => {
    let alive = true
    fetchUser(id)
      .then(u => { if (alive) apply(u) })
      .catch(e => { if (alive) setError(getApiError(e)) })
    return () => { alive = false }
  }, [id])

  const run = async (action: () => Promise<void>, message: string) => {
    setError(''); setNotice(''); setBusy(true)
    try { await action(); setNotice(message) } catch (e) { setError(getApiError(e)) } finally { setBusy(false) }
  }

  const reload = async () => apply(await fetchUser(id))

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user) return
    void run(async () => {
      await updateUser(user.id, { name, email, role, ...(password ? { password } : {}) })
      await reload()
    }, 'Changes saved.')
  }

  if (!user) return <div>
    <Link to="/admin/users" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:underline"><ArrowLeft size={16} /> Back to users</Link>
    {error ? <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div> : <p className="text-sm text-slate-400">Loading…</p>}
  </div>

  const isSelf = admin?.id === user.id

  return <div className="mx-auto max-w-4xl space-y-6">
    <Link to="/admin/users" className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:underline"><ArrowLeft size={16} /> Back to users</Link>

    <div className="flex flex-wrap items-center gap-3">
      <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900">{user.name}</h1>
      <span className={`badge ${user.role === 'admin' ? 'bg-purple-100 text-purple-800' : 'bg-slate-100 text-slate-600'}`}>{user.role === 'admin' ? 'Administrator' : 'User'}</span>
      <span className={`badge ${user.disabled ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-800'}`}>{user.disabled ? 'Suspended' : 'Active'}</span>
    </div>
    <p className="-mt-3 text-sm text-slate-500">Joined {formatDate(user.createdAt)} · Last login {user.lastLoginAt ? formatDate(user.lastLoginAt) : 'never'} · {user.assessmentCount} assessments</p>

    {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
    {notice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}

    <form onSubmit={save} className="surface-card space-y-5">
      <h2 className="section-title">Edit account</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block"><span className="text-sm font-semibold text-slate-700">Full name</span><input className={field} value={name} onChange={e => setName(e.target.value)} required minLength={2} maxLength={60} /></label>
        <label className="block"><span className="text-sm font-semibold text-slate-700">E-mail</span><input className={field} type="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
        <label className="block"><span className="text-sm font-semibold text-slate-700">Role</span>
          <select className={field} value={role} onChange={e => setRole(e.target.value as 'user' | 'admin')} disabled={isSelf}><option value="user">User</option><option value="admin">Administrator</option></select></label>
        <label className="block"><span className="text-sm font-semibold text-slate-700">New password <span className="font-normal text-slate-400">(leave empty to keep)</span></span>
          <input className={field} type="password" value={password} onChange={e => setPassword(e.target.value)} minLength={8} maxLength={72} autoComplete="new-password" disabled={isSelf} placeholder={isSelf ? 'Change it in server/.env' : 'At least 8 characters'} /></label>
      </div>
      {isSelf && <p className="text-xs text-slate-500">This is your own account. Your role cannot be changed here, and your password is set with <code>ADMIN_PASSWORD</code> in <code>server/.env</code>.</p>}
      <button type="submit" disabled={busy} className="btn-primary">{busy ? <LoaderCircle className="animate-spin" size={16} /> : <Save size={16} />} Save changes</button>
    </form>

    {!isSelf && <section className="surface-card">
      <h2 className="section-title">Account actions</h2>
      <div className="mt-4 flex flex-wrap gap-3">
        <button disabled={busy} className="btn-secondary" onClick={() => void run(async () => { await updateUser(user.id, { disabled: !user.disabled }); await reload() }, user.disabled ? 'Account re-activated.' : 'Account suspended and signed out.')}>
          {user.disabled ? <><UserCheck size={15} /> Re-activate account</> : <><UserX size={15} /> Suspend account</>}
        </button>
        <button disabled={busy} className="btn-secondary" onClick={() => void run(() => signOutUser(user.id), 'All sessions of this account were ended.')}><LogOut size={15} /> Sign out everywhere</button>
        <button disabled={busy} className="btn-danger" onClick={() => {
          if (!window.confirm(`Delete ${user.name} and all of their ${user.assessmentCount} assessments? This cannot be undone.`)) return
          void run(async () => { await deleteUser(user.id); navigate('/admin/users') }, 'Account deleted.')
        }}><Trash2 size={15} /> Delete account</button>
      </div>
      <p className="mt-3 text-xs text-slate-500">A suspended user cannot log in. Deleting removes the account and its saved assessments.</p>
    </section>}

    <section className="surface-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="section-title">Saved assessments</h2>
        {user.assessments.length > 0 && <button disabled={busy} className="btn-danger px-3! py-2! text-xs" onClick={() => {
          if (!window.confirm('Delete all assessments of this user?')) return
          void run(async () => { await clearUserAssessments(user.id); await reload() }, 'Assessments deleted.')
        }}><Trash2 size={13} /> Delete all</button>}
      </div>
      {user.assessments.length === 0 ? <p className="mt-4 text-sm text-slate-400">This user has not saved any assessment.</p> : (
        <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[520px] text-left text-sm">
          <thead className="text-xs text-slate-400"><tr><th className="py-2 font-semibold">Date</th><th className="py-2 font-semibold">BMI</th><th className="py-2 font-semibold">Category</th><th className="py-2 font-semibold">Type</th><th className="py-2" /></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {user.assessments.map(a => <tr key={a.id}>
              <td className="py-3 text-slate-600">{formatDate(a.date)}</td>
              <td className="py-3 font-semibold text-slate-800">{a.bmi}{a.predicted !== undefined && <span className="ml-2 text-xs font-normal text-slate-400">→ {a.predicted}</span>}</td>
              <td className="py-3"><CategoryBadge category={a.category} /></td>
              <td className="py-3 text-slate-500">{a.source === 'ml' ? 'ML estimate' : 'Calculated'}</td>
              <td className="py-3 text-right"><button disabled={busy} onClick={() => void run(async () => { await deleteAssessment(a.id); await reload() }, 'Assessment deleted.')} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Delete this assessment"><Trash2 size={15} /></button></td>
            </tr>)}
          </tbody>
        </table></div>
      )}
    </section>
  </div>
}
