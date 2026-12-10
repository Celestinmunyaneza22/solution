import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import Navbar from './Navbar'

export default function Layout({ online, dbOnline }: { online: boolean | null; dbOnline: boolean | null }) {
  const [menuOpen, setMenuOpen] = useState(false)
  return <div className="min-h-screen bg-[#f6f9f7]">
    <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
    <div className="lg:pl-[264px]">
      <Navbar online={online} dbOnline={dbOnline} onMenu={() => setMenuOpen(true)} />
      <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-9 lg:py-9"><Outlet /></main>
      <footer className="mx-4 border-t border-slate-200 px-0 py-6 text-xs text-slate-400 sm:mx-6 lg:mx-9">
        <div className="flex flex-wrap justify-between gap-2"><span>&copy;CELESTIN <b className="text-emerald-600 ml-120"></b> HEALTH INSIGHTS</span><span>BMI is a screening measure, not a diagnosis.</span></div>
      </footer>
    </div>
  </div>
}