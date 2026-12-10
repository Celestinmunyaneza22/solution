import { Apple, Bean, Droplets, ExternalLink, Play, Salad } from 'lucide-react'
import LatestPosts from '../components/LatestPosts'
import PageHeading from '../components/PageHeading'
import { mealIdeas, plate } from '../data/guides'
import { youtubeSearch } from '../lib/youtube'

const groups = [
  { icon: Bean, title: 'Protein foods', desc: 'Support muscle maintenance and many body functions.', items: ['Beans, peas and lentils', 'Eggs, fish and lean poultry', 'Milk, yoghurt or fortified alternatives', 'Groundnuts and seeds'], tone: 'bg-emerald-50 text-emerald-700' },
  { icon: Salad, title: 'Fruits & vegetables', desc: 'Provide fibre, vitamins, minerals and variety.', items: ['Choose a range of colours', 'Use seasonal local produce', 'Include vegetables in main meals', 'Choose whole fruit more often than juice'], tone: 'bg-orange-50 text-orange-600' },
  { icon: Apple, title: 'Whole grains & staples', desc: 'Provide energy and, where whole grain, useful fibre.', items: ['Oats and whole-grain cereals', 'Brown rice and whole maize', 'Sweet potatoes and other tubers', 'Whole-grain breads where available'], tone: 'bg-blue-50 text-blue-600' },
]

const videos = [
  { label: 'Build a balanced plate', query: 'how to build a healthy balanced plate' },
  { label: 'Healthy African meals', query: 'healthy balanced African meals ideas' },
  { label: 'Cheap healthy meal prep', query: 'cheap healthy meal prep ideas' },
]

/** Donut chart of the balanced plate. Each segment is a stroked circle arc. */
function PlateChart() {
  const radius = 40
  const circumference = 2 * Math.PI * radius
  let offset = 0
  return <svg viewBox="0 0 120 120" role="img" aria-label="A balanced plate: half vegetables and fruits, a quarter staples, a quarter protein" className="mx-auto h-auto w-full max-w-[260px]">
    <circle cx="60" cy="60" r="56" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="2" />
    <g transform="rotate(-90 60 60)">
      {plate.map(part => {
        const length = (part.share / 100) * circumference
        const segment = <circle key={part.name} cx="60" cy="60" r={radius} fill="none" stroke={part.color} strokeWidth="30" strokeDasharray={`${length} ${circumference - length}`} strokeDashoffset={-offset} />
        offset += length
        return segment
      })}
    </g>
    <circle cx="60" cy="60" r="25" fill="white" />
    <text x="60" y="58" textAnchor="middle" fontSize="8" fontWeight="700" fill="#0f172a">Complete</text>
    <text x="60" y="68" textAnchor="middle" fontSize="8" fontWeight="700" fill="#0f172a">meal</text>
  </svg>
}

export default function Nutrition() {
  return <>
    <PageHeading eyebrow="EVERYDAY NOURISHMENT" title="A balanced nutrition guide" description="Build varied, practical meals from accessible food groups. These are general education ideas, not an individual diet prescription." />

    <section className="surface-card">
      <p className="section-kicker">EAT COMPLETE FOODS</p>
      <h2 className="section-title">What a complete plate looks like</h2>
      <div className="mt-6 grid items-center gap-8 lg:grid-cols-[0.8fr_1.2fr]">
        <PlateChart />
        <div>
          <ul className="space-y-4">
            {plate.map(part => (
              <li key={part.name} className="flex gap-4">
                <span className="mt-1.5 h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: part.color }} />
                <div><p className="font-bold text-slate-900">{part.name} <span className="font-semibold text-slate-400">· about {part.share}% of the plate</span></p>
                  <p className="mt-1 text-sm leading-6 text-slate-500">{part.examples}</p></div>
              </li>
            ))}
          </ul>
          <p className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm leading-6 text-emerald-900"><b>Add:</b> a small amount of healthy fat (avocado, groundnuts or a little cooking oil) and drink water with your meal.</p>
        </div>
      </div>
    </section>

    <section className="mt-6">
      <h2 className="section-title">Complete meal ideas</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {mealIdeas.map(meal => (
          <article key={meal.title} className="surface-card py-5!"><p className="text-[10px] font-bold uppercase tracking-widest text-emerald-700">{meal.title}</p><p className="mt-2 text-sm leading-6 text-slate-600">{meal.text}</p></article>
        ))}
      </div>
    </section>

    <section className="mt-10">
      <h2 className="section-title">Food groups</h2>
      <div className="mt-4 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {groups.map(g => (
          <section className="surface-card" key={g.title}>
            <div className={`mb-5 flex h-12 w-12 items-center justify-center rounded-2xl ${g.tone}`}><g.icon size={22} /></div>
            <h3 className="text-lg font-bold text-slate-900">{g.title}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">{g.desc}</p>
            <ul className="mt-5 space-y-3">{g.items.map(x => <li className="flex gap-2 text-sm text-slate-600" key={x}><span className="text-emerald-600">✓</span>{x}</li>)}</ul>
          </section>
        ))}
      </div>
    </section>

    <section className="surface-card mt-10">
      <p className="section-kicker">WATCH AND LEARN</p>
      <h2 className="section-title">Video lessons on YouTube</h2>
      <p className="mt-2 text-sm text-slate-500">These links open YouTube searches, so you always see current videos.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        {videos.map(v => <a key={v.query} href={youtubeSearch(v.query)} target="_blank" rel="noopener noreferrer" className="btn-secondary"><Play size={14} fill="currentColor" /> {v.label} <ExternalLink size={13} /></a>)}
      </div>
    </section>

    <LatestPosts category="nutrition" title="Latest nutrition lessons" />

    <section className="surface-card mt-10">
      <div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-700"><Droplets /></div><div><p className="font-bold text-slate-900">Practical everyday habits</p><p className="text-xs text-slate-500">Keep changes realistic and sustainable.</p></div></div>
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <Tip title="Variety matters" text="Include different food groups across the day rather than relying on one food." />
        <Tip title="Hydrate regularly" text="Water is a useful everyday drink; needs vary with activity, climate and health." />
        <Tip title="Be realistic" text="Plan meals around foods that are affordable, available and familiar to you." />
        <Tip title="Seek personal advice" text="A qualified nutrition professional can account for allergies, health conditions and individual needs." />
      </div>
    </section>
  </>
}

function Tip({ title, text }: { title: string; text: string }) {
  return <div><p className="text-sm font-bold text-slate-800">{title}</p><p className="mt-1 text-sm leading-6 text-slate-500">{text}</p></div>
}
