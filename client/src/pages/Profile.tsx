import { Database, LogOut, ShieldCheck } from 'lucide-react'
import PageHeading from '../components/PageHeading'
import { useAuth } from '../context/auth-context'

export default function Profile({ assessmentCount, dbOnline }: { assessmentCount: number; dbOnline: boolean | null }) {
  const { user, logout } = useAuth()
  if (!user) return null
  const initials = user.name.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase()
  const rows: [string, string][] = [
    ['Name', user.name],
    ['E-mail', user.email],
    ['Member since', new Date(user.createdAt).toLocaleDateString(undefined, { dateStyle: 'long' })],
    ['Saved assessments', String(assessmentCount)],
  ]
  return <>
    <PageHeading eyebrow="YOUR ACCOUNT" title="My account" description="Your profile details and where your Wellnest data is stored." />
    <div className="grid gap-5 xl:grid-cols-[1.1fr_.9fr]">
      <section className="surface-card">
        <div className="mb-6 flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 font-display text-xl font-extrabold text-emerald-800">{initials}</div>
          <div><p className="font-display text-xl font-bold text-slate-900">{user.name}</p><p className="text-sm text-slate-500">{user.email}</p></div>
        </div>
        <dl className="divide-y divide-slate-100">
          {rows.map(([label, value]) => <div key={label} className="flex justify-between gap-4 py-3 text-sm"><dt className="text-slate-500">{label}</dt><dd className="font-semibold text-slate-800">{value}</dd></div>)}
        </dl>
        <button onClick={() => void logout()} className="btn-danger mt-6"><LogOut size={16} /> Log out</button>
      </section>
      <section className="surface-card">
        <p className="section-kicker">YOUR DATA</p>
        <h2 className="section-title">Stored in MongoDB</h2>
        <div className="mt-5 space-y-4 text-sm leading-6 text-slate-600">
          <p className="flex gap-3"><Database className="mt-1 shrink-0 text-emerald-600" size={18} /><span>Your account and assessment history are saved in the MongoDB database used by this application. Database status: <strong className={dbOnline === false ? 'text-red-600' : 'text-emerald-700'}>{dbOnline === null ? 'checking…' : dbOnline ? 'connected' : 'unavailable'}</strong>.</span></p>
          <p className="flex gap-3"><ShieldCheck className="mt-1 shrink-0 text-emerald-600" size={18} /><span>Your password is never stored as plain text — only a salted bcrypt hash. Your assessments are only returned to your own account.</span></p>
        </div>
      </section>
    </div>
  </>
}
