import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatDate } from '../../lib/postMeta'
import { listUsers } from '../../services/adminApi'
import type { UserQuery } from '../../services/adminApi'
import { getApiError } from '../../services/api'
import type { UserList } from '../../types'

const select = 'rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500'

export default function AdminUsers() {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [role, setRole] = useState<UserQuery['role']>('')
  const [status, setStatus] = useState<UserQuery['status']>('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState<UserList | null>(null)
  const [error, setError] = useState('')

  // wait a moment after typing before searching
  useEffect(() => {
    const timer = window.setTimeout(() => { setQuery(search); setPage(1) }, 350)
    return () => window.clearTimeout(timer)
  }, [search])

  useEffect(() => {
    let alive = true
    listUsers({ search: query, role, status, page })
      .then(result => { if (alive) { setData(result); setError('') } })
      .catch(e => { if (alive) setError(getApiError(e)) })
    return () => { alive = false }
  }, [query, role, status, page])

  return <div>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900">Users<span className="text-emerald-500">.</span></h1>
        <p className="mt-2 text-sm text-slate-500">Create, edit, suspend or delete accounts and see their activity.</p></div>
      <Link to="/admin/users/new" className="btn-primary"><Plus size={16} /> New user</Link>
    </div>

    <div className="mb-5 flex flex-wrap gap-3">
      <label className="relative min-w-[220px] flex-1">
        <span className="sr-only">Search users</span>
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name or e-mail" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none focus:border-emerald-500" />
      </label>
      <select aria-label="Filter by role" className={select} value={role} onChange={e => { setRole(e.target.value as UserQuery['role']); setPage(1) }}>
        <option value="">All roles</option><option value="user">Users</option><option value="admin">Administrators</option>
      </select>
      <select aria-label="Filter by status" className={select} value={status} onChange={e => { setStatus(e.target.value as UserQuery['status']); setPage(1) }}>
        <option value="">Any status</option><option value="active">Active</option><option value="disabled">Suspended</option>
      </select>
    </div>

    {error && <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
    {!data && !error && <p className="text-sm text-slate-400">Loading users…</p>}

    {data && <div className="surface-card overflow-hidden p-0!">
      {data.items.length === 0 ? <div className="p-10 text-center text-sm text-slate-500">No user matches your search.</div> : (
        <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500"><tr>
            <th className="px-5 py-3 font-semibold">User</th><th className="px-5 py-3 font-semibold">Role</th><th className="px-5 py-3 font-semibold">Status</th>
            <th className="px-5 py-3 font-semibold">Assessments</th><th className="px-5 py-3 font-semibold">Joined</th><th className="px-5 py-3 font-semibold">Last login</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">
            {data.items.map(u => <tr key={u.id} className="hover:bg-slate-50/70">
              <td className="px-5 py-3.5"><Link to={`/admin/users/${u.id}`} className="font-semibold text-slate-900 hover:text-emerald-700">{u.name}</Link><span className="block text-xs text-slate-500">{u.email}</span></td>
              <td className="px-5 py-3.5"><span className={`badge ${u.role === 'admin' ? 'bg-purple-100 text-purple-800' : 'bg-slate-100 text-slate-600'}`}>{u.role === 'admin' ? 'Administrator' : 'User'}</span></td>
              <td className="px-5 py-3.5"><span className={`badge ${u.disabled ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-800'}`}>{u.disabled ? 'Suspended' : 'Active'}</span></td>
              <td className="px-5 py-3.5 text-slate-600">{u.assessmentCount}</td>
              <td className="px-5 py-3.5 text-slate-500">{formatDate(u.createdAt)}</td>
              <td className="px-5 py-3.5 text-slate-500">{u.lastLoginAt ? formatDate(u.lastLoginAt) : 'Never'}</td>
            </tr>)}
          </tbody>
        </table></div>
      )}
      <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
        <span>{data.total} account{data.total === 1 ? '' : 's'}</span>
        <div className="flex items-center gap-2">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={data.page <= 1} className="rounded-lg border border-slate-200 p-1.5 disabled:opacity-40" aria-label="Previous page"><ChevronLeft size={15} /></button>
          <span>Page {data.page} of {data.pages}</span>
          <button onClick={() => setPage(p => Math.min(data.pages, p + 1))} disabled={data.page >= data.pages} className="rounded-lg border border-slate-200 p-1.5 disabled:opacity-40" aria-label="Next page"><ChevronRight size={15} /></button>
        </div>
      </div>
    </div>}
  </div>
}
