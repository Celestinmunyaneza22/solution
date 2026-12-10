import { Trash2 } from 'lucide-react'
import PageHeading from '../components/PageHeading'
import CategoryBadge from '../components/CategoryBadge'
import type { Assessment } from '../types'

export default function History({history,onClear}:{history:Assessment[];onClear:()=>void}) {
  return <>
    <div className="flex flex-wrap items-start justify-between gap-4"><PageHeading eyebrow="YOUR RECORDS" title="Assessment history" description="Review BMI calculations and experimental estimates saved in your account."/>
      {history.length>0 && <button onClick={()=>{if(window.confirm('Delete all saved assessments from your account?')) onClear()}} className="btn-danger"><Trash2 size={16}/> Clear history</button>}
    </div>
    <section className="surface-card">
      {history.length ? <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead><tr className="border-b border-slate-100 text-xs uppercase tracking-wider text-slate-400"><th className="px-3 py-4">Date</th><th className="px-3 py-4">BMI</th><th className="px-3 py-4">Category</th><th className="px-3 py-4">ML estimate</th><th className="px-3 py-4">Type</th></tr></thead><tbody>{history.map(item=><tr key={item.id} className="border-b border-slate-50 last:border-0"><td className="px-3 py-4 text-slate-600">{new Date(item.date).toLocaleString()}</td><td className="px-3 py-4 font-bold text-slate-900">{item.bmi.toFixed(1)}</td><td className="px-3 py-4"><CategoryBadge category={item.category}/></td><td className="px-3 py-4 text-slate-600">{item.predicted ? `${item.predicted.toFixed(1)} (${item.predictedCategory})` : '—'}</td><td className="px-3 py-4 text-slate-500">{item.source === 'ml' ? 'ML prediction' : 'BMI calculation'}</td></tr>)}</tbody></table></div> : <div className="empty-state py-16"><p className="font-semibold text-slate-800">No saved assessments yet</p><p className="mt-2 text-sm text-slate-500">Complete a BMI assessment and it will appear here.</p></div>}
    </section>
    <p className="mt-4 text-xs leading-5 text-slate-400">These records are stored in your Wellnest account (MongoDB) and are only visible to you.</p>
  </>
}