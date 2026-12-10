import { useState } from 'react'
import { Activity, BookOpenText, ExternalLink, LayoutDashboard, LogOut, Menu, Settings, ShieldCheck, Users, X } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAdmin } from '../context/admin-context'

const links = [
  { to: '/admin', label: 'Overview & visitors', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users', icon: Users, end: false },
  { to: '/admin/posts', label: 'Posts', icon: BookOpenText, end: false },
  { to: '/admin/activity', label: 'Activity log', icon: Activity, end: false },
  { to: '/admin/settings', label: 'Settings', icon: Settings, end: false },
]

/** The administrator's own workspace. It looks different from the user app on purpose. */
export default function AdminLayout() {
  const { admin, logout } = useAdmin()
  const [open, setOpen] = useState(false)

  return <div className="min-h-screen bg-slate-50">
    {open && <button aria-label="Close menu overlay" className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden" onClick={() => setOpen(false)} />}
    <aside className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-slate-900 p-5 text-slate-200 transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="flex items-center gap-3 px-1">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500 text-white"><ShieldCheck size={22} /></span>
        <div><p className="font-display text-lg font-extrabold tracking-tight text-white">Celestin</p><p className="text-[10px] font-bold tracking-[.22em] text-emerald-300">ADMINISTRATION</p></div>
        <button onClick={() => setOpen(false)} className="ml-auto rounded-lg p-2 lg:hidden" aria-label="Close navigation"><X size={19} /></button>
      </div>

      <nav className="mt-10 flex flex-col gap-1" aria-label="Admin">
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}
            className={({ isActive }) => `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${isActive ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}>
            <Icon size={18} strokeWidth={1.9} /> {label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto space-y-3">
        <a href="/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-4 text-xs font-semibold text-slate-400 hover:text-white"><ExternalLink size={14} /> Open the user app</a>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <p className="truncate text-sm font-semibold text-white">{admin?.name}</p>
          <p className="truncate text-xs text-slate-400">{admin?.email}</p>
          <button onClick={() => void logout()} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 text-sm font-semibold text-white hover:bg-white/20"><LogOut size={15} /> Log out</button>
        </div>
      </div>
    </aside>

    <div className="lg:pl-64">
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:px-8">
        <button onClick={() => setOpen(true)} className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Open navigation"><Menu size={21} /></button>
        <span className="flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800"><ShieldCheck size={14} /> Administrator session</span>
        <span className="ml-auto hidden text-xs text-slate-400 sm:block">Your actions are recorded in the activity log</span>
      </header>
      <main className="mx-auto max-w-[1280px] px-4 py-7 sm:px-6 lg:px-8 lg:py-9"><Outlet /></main>
    </div>
  </div>
}
