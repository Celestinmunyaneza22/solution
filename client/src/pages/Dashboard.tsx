import { ArrowRight, ClipboardCheck, HeartPulse, Scale, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import StatCard from '../components/StatCard'
import { useAuth } from '../context/auth-context'
import CategoryBadge from '../components/CategoryBadge'
import type { Assessment, BmiCategory } from '../types'

const colors: Record<BmiCategory, string> = { Underweight: '#f4b740', Healthy: '#10b981', Overweight: '#f59e0b', Obese: '#ef4444' }

export default function Dashboard({ history }: { history: Assessment[] }) {
  const { user } = useAuth()
  const firstName = user?.name.split(' ')[0] ?? ''
  const latest = history[0]
  const average = history.length ? history.reduce((sum, item) => sum + item.bmi, 0) / history.length : null
  const counts = (['Underweight','Healthy','Overweight','Obese'] as BmiCategory[]).map(name => ({ name, value: history.filter(x => x.category === name).length })).filter(x => x.value)
  return <>
    <section className="hero-banner">
      <div className="relative z-10 max-w-2xl">
        <p className="text-xs font-bold tracking-[.2em] text-emerald-200">{firstName ? `WELCOME BACK, ${firstName.toUpperCase()}` : 'YOUR WELLNESS JOURNEY'}</p>
        <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight sm:text-4xl">Understand your health.<br/><span className="text-emerald-300">One step at a time.</span></h1>
        <p className="mt-4 max-w-xl text-sm leading-6 text-emerald-100">Track your BMI, explore lifestyle insights and build healthy habits that fit your everyday life.</p>
        <Link to="/assessment" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-emerald-950 hover:bg-emerald-50">Start an assessment <ArrowRight size={16}/></Link>
      </div>
      <div className="hero-orbit"><div className="hero-orbit-inner"><HeartPulse size={66} strokeWidth={1.2}/></div></div>
    </section>
    <div className="mb-5 flex items-center justify-between"><div><p className="section-kicker">AT A GLANCE</p><h2 className="section-title">Your activity</h2></div><Link to="/history" className="text-sm font-semibold text-emerald-700">View history <ArrowRight className="ml-1 inline" size={15}/></Link></div>
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Latest BMI" value={latest ? latest.bmi.toFixed(1) : '—'} helper={latest ? latest.category : 'No assessment yet'} icon={Scale}/>
      <StatCard label="Saved assessments" value={String(history.length)} helper="Saved in your account" icon={ClipboardCheck} tint="blue"/>
      <StatCard label="Average BMI" value={average ? average.toFixed(1) : '—'} helper="Across saved assessments" icon={Sparkles} tint="purple"/>
      <StatCard label="Latest category" value={latest?.category || '—'} helper="Adult reference categories" icon={HeartPulse} tint="orange"/>
    </section>
    <section className="mt-6 grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
      <div className="surface-card">
        <div className="mb-5 flex items-center justify-between"><div><p className="section-kicker">RECENT ACTIVITY</p><h2 className="section-title">Recent assessments</h2></div><Link to="/history" className="text-sm font-semibold text-emerald-700">View details →</Link></div>
        {history.length ? <div className="divide-y divide-slate-100">{history.slice(0,5).map(item => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="text-sm font-semibold text-slate-800">{new Date(item.date).toLocaleDateString(undefined,{dateStyle:'medium'})}</p><p className="mt-1 text-xs text-slate-400">{item.source === 'ml' ? 'ML estimate requested' : 'BMI calculation'}</p></div><div className="flex items-center gap-4"><strong className="text-lg text-slate-800">{item.bmi.toFixed(1)}</strong><CategoryBadge category={item.category}/></div></div>)}</div> : <div className="empty-state"><div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700"><ClipboardCheck/></div><p className="font-semibold text-slate-800">No assessments yet</p><p className="mt-1 text-sm text-slate-500">Your saved BMI checks will appear here.</p><Link to="/assessment" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700">Create your first assessment <ArrowRight size={15}/></Link></div>}
      </div>
      <div className="surface-card">
        <p className="section-kicker">YOUR RANGE</p><h2 className="section-title">Assessment categories</h2>
        {counts.length ? <div className="mt-3 h-48"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={counts} dataKey="value" nameKey="name" innerRadius={48} outerRadius={75} paddingAngle={4}>{counts.map(x => <Cell key={x.name} fill={colors[x.name]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer></div> : <div className="flex h-44 items-center justify-center text-center text-sm text-slate-400">Complete an assessment to see<br/>your category distribution.</div>}
        <div className="mt-2 grid grid-cols-2 gap-3">{(['Underweight','Healthy','Overweight','Obese'] as BmiCategory[]).map(name => <div key={name} className="flex items-center gap-2 text-xs text-slate-600"><i className="h-2.5 w-2.5 rounded-full" style={{background:colors[name]}}/>{name}</div>)}</div>
      </div>
    </section>
    <p className="mt-5 text-xs leading-5 text-slate-400">BMI is a screening measure, not a diagnosis. Adult BMI categories may not be appropriate for children, teenagers, pregnancy or some older adults.</p>
  </>
}