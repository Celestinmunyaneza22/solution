import { Activity, Apple, BookOpenText, ChartNoAxesCombined, ClipboardList, HeartPulse, LayoutDashboard, Leaf, UserRound, X } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const links = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/assessment', label: 'BMI assessment', icon: HeartPulse },
  { to: '/history', label: 'Assessment history', icon: ClipboardList },
  { to: '/insights', label: 'BMI insights', icon: ChartNoAxesCombined },
  { to: '/learn', label: 'Learn', icon: BookOpenText },
  { to: '/nutrition', label: 'Nutrition guide', icon: Apple },
  { to: '/activity', label: 'Activity guide', icon: Activity },
  { to: '/profile', label: 'My account', icon: UserRound },
]

export default function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <>
    {open && <button aria-label="Close menu overlay" className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden" onClick={onClose} />}
    <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
      <div className="flex items-center gap-3 px-2 py-2">
        <div className="brand-mark"><Leaf size={23} /></div>
        <div><p className="font-display text-xl font-extrabold tracking-tight">Celestin</p><p className="text-[10px] font-semibold tracking-[.22em] text-emerald-300">HEALTH & WELLNESS</p></div>
        <button onClick={onClose} className="ml-auto rounded-lg p-2 text-emerald-100 lg:hidden" aria-label="Close navigation"><X size={20}/></button>
      </div>
      <div className="mt-12 px-3 text-[10px] font-bold tracking-[.2em] text-emerald-400">WORKSPACE</div>
      <nav className="mt-4 flex flex-col gap-1">
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={onClose} className={({ isActive }) => `nav-item ${isActive ? 'nav-item-active' : ''}`}>
            <Icon size={18} strokeWidth={1.9}/><span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="rounded-2xl border border-emerald-800 bg-emerald-900/70 p-4">
          <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-800 text-emerald-200"><HeartPulse size={18}/></div>
          <p className="text-sm font-semibold">Small steps matter</p>
          <p className="mt-2 text-xs leading-5 text-emerald-200">Build sustainable habits at a pace that works for you.</p>
        </div>
        <p className="mt-5 px-2 text-[11px] text-emerald-400">Wellnest · Educational wellness tool</p>
      </div>
    </aside>
  </>
}