export default function PageHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div className="mb-8">
    <p className="text-[11px] font-bold tracking-[.2em] text-emerald-700">{eyebrow}</p>
    <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">{title}<span className="text-emerald-500">.</span></h1>
    <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">{description}</p>
  </div>
}