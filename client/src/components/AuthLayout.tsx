import { HeartPulse, Leaf, ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'

export default function AuthLayout({ title, subtitle, children, footer }: {
  title: string; subtitle: string; children: ReactNode; footer: ReactNode
}) {
  return <div className="grid min-h-screen bg-[#f6f9f7] lg:grid-cols-[1.05fr_.95fr]">
    <aside className="auth-aside hidden lg:flex">
      <div className="flex items-center gap-3">
        <div className="brand-mark"><Leaf size={23} /></div>
        <div><p className="font-display text-xl font-extrabold tracking-tight">Celestin</p><p className="text-[10px] font-semibold tracking-[.22em] text-emerald-300">HEALTH & WELLNESS</p></div>
      </div>
      <div className="max-w-md">
        <div className="hero-orbit-inner mb-8"><HeartPulse size={60} strokeWidth={1.3} /></div>
        <h2 className="font-display text-4xl font-extrabold leading-tight">Understand your health.<br /><span className="text-emerald-300">One step at a time.</span></h2>
        <p className="mt-5 text-sm leading-6 text-emerald-100">Create your private account to calculate your BMI, keep your assessment history and explore wellness guidance.</p>
      </div>
      <p className="flex items-center gap-2 text-xs text-emerald-300"><ShieldCheck size={15} /> Your assessments are saved to your account only.</p>
    </aside>
    <main className="flex items-center justify-center px-5 py-10 sm:px-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex items-center gap-3 lg:hidden">
          <div className="brand-mark"><Leaf size={23} /></div>
          <p className="font-display text-xl font-extrabold tracking-tight text-emerald-950">Celestin</p>
        </div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900">{title}<span className="text-emerald-500">.</span></h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">{subtitle}</p>
        <div className="surface-card mt-8">{children}</div>
        <div className="mt-6 text-center text-sm text-slate-500">{footer}</div>
        <p className="mt-8 text-center text-xs text-slate-400">BMI is a screening measure, not a diagnosis.</p>
      </div>
    </main>
  </div>
}
