import { useCallback, useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { fetchActivity } from '../../services/adminApi'
import { getApiError } from '../../services/api'
import type { AuditEntry } from '../../types'

const labels: Record<string, string> = {
  'admin.login': 'Administrator login',
  'admin.login_failed': 'Failed administrator login',
  'admin.logout': 'Administrator logout',
  'user.create': 'User created',
  'user.update': 'User updated',
  'user.delete': 'User deleted',
  'user.sign_out': 'User signed out',
  'assessments.clear': 'Assessments cleared',
  'assessment.delete': 'Assessment deleted',
  'post.create': 'Post created',
  'post.update': 'Post updated',
  'post.delete': 'Post deleted',
  'media.upload': 'Picture uploaded',
  'settings.update': 'Settings changed',
}

function tone(action: string): string {
  if (action.endsWith('failed')) return 'bg-red-100 text-red-700'
  if (action.endsWith('delete') || action === 'assessments.clear') return 'bg-orange-100 text-orange-800'
  if (action.startsWith('admin.')) return 'bg-purple-100 text-purple-800'
  return 'bg-emerald-100 text-emerald-800'
}

export default function AdminActivity() {
  const [rows, setRows] = useState<AuditEntry[] | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    fetchActivity()
      .then(items => { setRows(items); setError('') })
      .catch(e => setError(getApiError(e)))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  return <div>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900">Activity log<span className="text-emerald-500">.</span></h1>
        <p className="mt-2 text-sm text-slate-500">Every administrator login and every change made in the admin area. The newest 150 entries are shown.</p></div>
      <button onClick={load} disabled={loading} className="btn-secondary"><RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Refresh</button>
    </div>
    {error && <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
    {rows === null && !error && <p className="text-sm text-slate-400">Loading…</p>}
    {rows !== null && (rows.length === 0 ? <div className="empty-state text-sm text-slate-500">Nothing has been recorded yet.</div> : (
      <div className="surface-card overflow-hidden p-0!"><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm">
        <thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="px-5 py-3 font-semibold">When</th><th className="px-5 py-3 font-semibold">Action</th><th className="px-5 py-3 font-semibold">Concerning</th><th className="px-5 py-3 font-semibold">Details</th><th className="px-5 py-3 font-semibold">By</th></tr></thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map(r => <tr key={r.id}>
            <td className="whitespace-nowrap px-5 py-3 text-slate-500">{new Date(r.at).toLocaleString()}</td>
            <td className="px-5 py-3"><span className={`badge ${tone(r.action)}`}>{labels[r.action] ?? r.action}</span></td>
            <td className="max-w-[220px] truncate px-5 py-3 text-slate-700" title={r.target}>{r.target || '—'}</td>
            <td className="px-5 py-3 text-slate-500">{r.details || '—'}</td>
            <td className="px-5 py-3 text-slate-500">{r.admin || '—'}</td>
          </tr>)}
        </tbody>
      </table></div></div>
    ))}
  </div>
}
