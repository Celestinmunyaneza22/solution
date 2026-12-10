import { useCallback, useEffect, useState } from 'react'
import { Activity, Eye, FilePenLine, RefreshCw, UserPlus, Users, Globe } from 'lucide-react'
import { Link } from 'react-router-dom'
import BarChart from '../../components/BarChart'
import StatCard from '../../components/StatCard'
import { categoryMeta, formatDate } from '../../lib/postMeta'
import { fetchAdminStats } from '../../services/adminApi'
import { getApiError } from '../../services/api'
import type { AdminStats } from '../../types'

const ranges = [7, 14, 30] as const

export default function AdminOverview() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [error, setError] = useState('')
  const [range, setRange] = useState<(typeof ranges)[number]>(14)
  const [loading, setLoading] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    fetchAdminStats()
      .then(data => { setStats(data); setError('') })
      .catch(e => setError(getApiError(e)))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  if (error && !stats) return <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
  if (!stats) return <p className="text-sm text-slate-400">Loading statistics…</p>

  const t = stats.totals
  const deviceTotal = Object.values(stats.devices).reduce((a, b) => a + b, 0)
  const series = stats.series.slice(-range)
  const n = (v: number) => v.toLocaleString()

  return <div className="space-y-6">
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Total visits" value={n(t.visits)} helper="Every browser session since you started counting" icon={Eye} />
      <StatCard label="Unique visitors" value={n(t.uniqueVisitors)} helper="Different browsers (anonymous)" icon={Users} tint="blue" />
      <StatCard label="Visits today" value={n(t.today)} helper={`Time zone UTC${stats.timezone}`} icon={Activity} tint="orange" />
      <StatCard label="Last 7 days" value={n(t.last7Visits)} helper={`${n(t.last7Unique)} unique visitors`} icon={Globe} tint="purple" />
    </div>
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Last 30 days" value={n(t.last30Visits)} helper={`${n(t.last30Unique)} unique visitors`} icon={Eye} />
      <StatCard label="Registered users" value={n(t.users)} helper={`${n(t.newUsers7)} new in the last 7 days`} icon={UserPlus} tint="blue" />
      <StatCard label="Assessments saved" value={n(t.assessments)} helper="BMI checks by all users" icon={Activity} tint="orange" />
      <StatCard label="Posts" value={`${t.publishedPosts} / ${t.posts}`} helper={`published / total · ${n(t.postViews)} views`} icon={FilePenLine} tint="purple" />
    </div>

    <section className="surface-card">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div><p className="section-kicker">VISITORS</p><h2 className="section-title">Visits per day</h2></div>
        <div className="flex items-center gap-2">
          {ranges.map(r => (
            <button key={r} onClick={() => setRange(r)} aria-pressed={range === r} className={`rounded-lg px-3 py-1.5 text-xs font-bold ${range === r ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{r} days</button>
          ))}
          <button onClick={load} disabled={loading} className="btn-secondary px-3! py-1.5! text-xs" aria-label="Refresh statistics"><RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh</button>
        </div>
      </div>
      <BarChart data={series} />
      <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-500">
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-emerald-400" /> Visits</span>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-emerald-700" /> Unique visitors</span>
        <span>A visit is counted once per browser session. Your own visits as admin are not counted.</span>
      </p>
    </section>

    <div className="grid gap-6 lg:grid-cols-3">
      <section className="surface-card">
        <h2 className="section-title">Devices</h2>
        {deviceTotal === 0 ? <p className="mt-4 text-sm text-slate-400">No visits yet.</p> : <ul className="mt-5 space-y-4">
          {['desktop', 'mobile', 'tablet'].map(name => {
            const count = stats.devices[name] ?? 0
            const pct = Math.round((count / deviceTotal) * 100)
            return <li key={name}><div className="mb-1.5 flex justify-between text-sm"><span className="font-semibold capitalize text-slate-700">{name}</span><span className="text-slate-500">{count} · {pct}%</span></div><div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-emerald-500" style={{ width: `${pct}%` }} /></div></li>
          })}
        </ul>}
      </section>

      <section className="surface-card">
        <h2 className="section-title">Where visitors come from</h2>
        <ul className="mt-5 space-y-3 text-sm">
          <li className="flex justify-between"><span className="text-slate-600">Direct (typed link, bookmark)</span><b>{stats.direct}</b></li>
          {stats.referrers.map(r => <li key={r.name} className="flex justify-between gap-3"><span className="truncate text-slate-600">{r.name}</span><b>{r.count}</b></li>)}
        </ul>
        {stats.pages.length > 0 && <>
          <h3 className="mt-6 text-sm font-bold text-slate-800">Entry pages</h3>
          <ul className="mt-3 space-y-2 text-sm">{stats.pages.map(p => <li key={p.name} className="flex justify-between gap-3"><span className="truncate font-mono text-xs text-slate-600">{p.name}</span><b>{p.count}</b></li>)}</ul>
        </>}
      </section>

      <section className="surface-card">
        <h2 className="section-title">Most viewed posts</h2>
        {stats.topPosts.length === 0 ? <p className="mt-4 text-sm text-slate-400">No posts yet. <Link to="/admin/posts/new" className="font-semibold text-emerald-700 underline">Write the first one</Link>.</p> : <ul className="mt-5 space-y-3">
          {stats.topPosts.map(p => <li key={p.id} className="flex items-start justify-between gap-3 text-sm">
            <Link to={`/admin/posts/${p.id}`} className="font-semibold text-slate-800 hover:text-emerald-700">{p.title}<span className="block text-xs font-normal text-slate-400">{categoryMeta[p.category].label}{p.published ? '' : ' · draft'}</span></Link>
            <span className="flex shrink-0 items-center gap-1 text-slate-500"><Eye size={13} /> {p.views}</span>
          </li>)}
        </ul>}
      </section>
    </div>

    <section className="surface-card">
      <h2 className="section-title">Newest users</h2>
      {stats.recentUsers.length === 0 ? <p className="mt-4 text-sm text-slate-400">No one has registered yet.</p> : (
        <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[480px] text-left text-sm">
          <thead className="text-xs text-slate-400"><tr><th className="py-2 font-semibold">Name</th><th className="py-2 font-semibold">E-mail</th><th className="py-2 font-semibold">Joined</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{stats.recentUsers.map(u => <tr key={u.email}><td className="py-3 font-semibold text-slate-800">{u.name}</td><td className="py-3 text-slate-600">{u.email}</td><td className="py-3 text-slate-500">{formatDate(u.createdAt)}</td></tr>)}</tbody>
        </table></div>
      )}
    </section>
  </div>
}
