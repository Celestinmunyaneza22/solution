import type { LucideIcon } from 'lucide-react'

export default function StatCard({ label, value, helper, icon: Icon, tint = 'green' }: {
  label: string; value: string; helper: string; icon: LucideIcon; tint?: 'green' | 'blue' | 'orange' | 'purple'
}) {
  return (
    <article className="stat-card">
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className={`stat-icon tint-${tint}`}><Icon size={19} /></span>
      </div>
      <p className="mt-5 font-display text-3xl font-extrabold tracking-tight text-slate-900">{value}</p>
      <p className="mt-2 text-xs text-slate-500">{helper}</p>
    </article>
  )
}