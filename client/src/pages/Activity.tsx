import { Bike, Dumbbell, ExternalLink, Footprints, PersonStanding, Play, ShieldCheck } from 'lucide-react'
import ExerciseFigure from '../components/ExerciseFigure'
import LatestPosts from '../components/LatestPosts'
import PageHeading from '../components/PageHeading'
import { exercises, sports } from '../data/guides'
import { youtubeSearch } from '../lib/youtube'

const activities = [
  { icon: Footprints, title: 'Walking', level: 'Beginner friendly', desc: 'A simple way to add movement. Start with a comfortable 10–15 minute walk and build up gradually.' },
  { icon: Bike, title: 'Cycling', level: 'Low-impact option', desc: 'Cycling can support cardiovascular fitness. Adjust the pace and route to your comfort and safety.' },
  { icon: PersonStanding, title: 'Yoga & mobility', level: 'Flexible intensity', desc: 'Gentle mobility and balance exercises may support flexibility, movement confidence and relaxation.' },
  { icon: Dumbbell, title: 'Strength exercises', level: 'Build gradually', desc: 'Body-weight movements or resistance training can help build and maintain muscle strength.' },
]

function VideoLink({ query, label = 'Watch tutorials on YouTube' }: { query: string; label?: string }) {
  return <a href={youtubeSearch(query)} target="_blank" rel="noopener noreferrer" className="btn-secondary mt-auto self-start px-3.5! py-2.5! text-xs">
    <Play size={13} fill="currentColor" /> {label} <ExternalLink size={12} />
  </a>
}

export default function Activity() {
  return <>
    <PageHeading eyebrow="MOVE IN WAYS YOU ENJOY" title="Everyday activity guide" description="Choose movement that suits your abilities, starting point and environment. Build up gradually and allow time to recover." />

    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
      {activities.map(a => (
        <article className="surface-card" key={a.title}>
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700"><a.icon size={23} /></div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-700">{a.level}</p>
          <h2 className="mt-2 text-lg font-bold text-slate-900">{a.title}</h2>
          <p className="mt-3 text-sm leading-6 text-slate-500">{a.desc}</p>
        </article>
      ))}
    </div>

    <section className="mt-12">
      <p className="section-kicker">PHYSICAL EXERCISES</p>
      <h2 className="section-title">How to do 6 simple exercises</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Every picture shows the start and the finish of the movement. No equipment is needed. Warm up for 5 minutes first (walk on the spot, circle your shoulders and hips).</p>
      <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {exercises.map(ex => (
          <article key={ex.id} className="surface-card flex flex-col">
            <ExerciseFigure poses={ex.poses} name={ex.name} />
            <div className="mt-5 flex items-center justify-between gap-3">
              <h3 className="font-display text-xl font-bold text-slate-900">{ex.name}</h3>
              <span className={`badge ${ex.level === 'Beginner' ? 'bg-emerald-100 text-emerald-800' : 'bg-orange-100 text-orange-800'}`}>{ex.level}</span>
            </div>
            <p className="mt-1 text-xs font-semibold text-emerald-700">{ex.target}</p>
            <ol className="mt-4 space-y-2.5 text-sm leading-6 text-slate-600">
              {ex.steps.map((step, i) => (
                <li key={step} className="flex gap-3"><span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-bold text-emerald-800">{i + 1}</span>{step}</li>
              ))}
            </ol>
            <p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600"><b>How much:</b> {ex.dose}.<br /><b>Tip:</b> {ex.tip}</p>
            <div className="mt-5 flex"><VideoLink query={ex.video} /></div>
          </article>
        ))}
      </div>
    </section>

    <section className="mt-12">
      <p className="section-kicker">SPORTS</p>
      <h2 className="section-title">Practise a sport safely</h2>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {sports.map(sport => (
          <article key={sport.name} className="surface-card flex flex-col">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><sport.icon size={21} /></span>
              <h3 className="font-display text-lg font-bold text-slate-900">{sport.name}</h3>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-500">{sport.benefits}</p>
            <ul className="mt-4 space-y-2 text-sm leading-6 text-slate-600">
              {sport.tips.map(tip => <li key={tip} className="flex gap-2"><span className="text-emerald-600">✓</span>{tip}</li>)}
            </ul>
            <div className="mt-5 flex pt-1"><VideoLink query={sport.video} /></div>
          </article>
        ))}
      </div>
    </section>

    <LatestPosts category="exercise" title="Latest exercise lessons" />
    <LatestPosts category="sport" title="Latest sport lessons" />

    <section className="surface-card mt-10">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700"><ShieldCheck /></div>
        <h2 className="font-bold text-slate-900">Start where you are</h2>
      </div>
      <p className="mt-4 text-sm leading-7 text-slate-600">If you have been inactive, have a chronic condition, or experience pain, dizziness or unusual shortness of breath, seek appropriate professional advice before increasing activity. Stop if you feel unwell. Cool down with 5 minutes of slow walking and gentle stretching after exercise.</p>
    </section>
  </>
}
