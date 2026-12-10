import { LogOut, Menu, Wifi, WifiOff } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../context/auth-context'

const titles: Record<string, string> = {
  '/': 'Overview', '/assessment': 'BMI assessment', '/history': 'Assessment history',
  '/insights': 'BMI insights', '/nutrition': 'Nutrition guide', '/activity': 'Activity guide',
  '/profile': 'My account', '/learn': 'Learn'
}

type Props = { online: boolean | null; dbOnline: boolean | null; onMenu: () => void }

export default function Navbar({ online, dbOnline, onMenu }: Props) {
  const location = useLocation()
  const title = titles[location.pathname]
    ?? Object.entries(titles).find(([key]) => key !== '/' && location.pathname.startsWith(`${key}/`))?.[1]
    ?? 'Wellnest'
  const { user, logout } = useAuth()
  const problem = online === false || dbOnline === false
  const label = online === null ? 'Checking API' : online === false ? 'API unavailable' : dbOnline === false ? 'Database offline' : 'API connected'
  const initials = (user?.name ?? '?').split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase()
  return <header className="topbar">
    <div className="flex items-center gap-3">
      <button onClick={onMenu} aria-label="Open navigation" className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu size={21}/></button>
      <p className="text-sm text-slate-400">Workspace <span className="mx-2">/</span><strong className="font-semibold text-slate-700">{title}</strong></p>
    </div>
    <div className="flex items-center gap-4">
      <div className={`api-indicator ${online === null ? '' : problem ? 'api-offline' : 'api-online'}`}>
        {online && !problem ? <Wifi size={15}/> : <WifiOff size={15}/>}
        <span>{label}</span>
      </div>
      <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800" title={user?.email}>{initials}</div>
        <span className="hidden max-w-[140px] truncate text-sm font-semibold text-slate-700 sm:block">{user?.name}</span>
        <button onClick={() => void logout()} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100" aria-label="Log out">
          <LogOut size={16}/><span className="hidden sm:inline">Log out</span>
        </button>
      </div>
    </div>
  </header>
}
