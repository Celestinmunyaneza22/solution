import type { DayStat } from '../types'

/** Daily visits (green bars) with unique visitors on top (dark bars). Plain SVG, no chart library. */
export default function BarChart({ data }: { data: DayStat[] }) {
  const width = 640
  const height = 200
  const pad = { top: 12, bottom: 26, left: 30, right: 6 }
  const max = Math.max(4, ...data.map(d => d.visits))
  const niceMax = Math.ceil(max / 4) * 4
  const innerW = width - pad.left - pad.right
  const innerH = height - pad.top - pad.bottom
  const slot = innerW / Math.max(1, data.length)
  const barW = Math.min(26, slot * 0.7)
  const y = (v: number) => pad.top + innerH - (v / niceMax) * innerH
  const ticks = [0, niceMax / 2, niceMax]
  const label = (day: string) => day.slice(5).replace('-', '/')
  const labelIndexes = new Set([0, Math.floor((data.length - 1) / 2), data.length - 1])

  return <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label="Bar chart of visits per day">
    {ticks.map(t => <g key={t}>
      <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} stroke="#e2e8f0" strokeDasharray="3 4" />
      <text x={pad.left - 6} y={y(t) + 4} textAnchor="end" fontSize="10" fill="#94a3b8">{t}</text>
    </g>)}
    {data.map((d, i) => {
      const x = pad.left + i * slot + (slot - barW) / 2
      return <g key={d.day}>
        <title>{`${d.day}: ${d.visits} visits, ${d.unique} unique visitors`}</title>
        <rect x={x} y={y(d.visits)} width={barW} height={Math.max(0, pad.top + innerH - y(d.visits))} rx="3" fill="#34d399" />
        <rect x={x + barW * 0.22} y={y(d.unique)} width={barW * 0.56} height={Math.max(0, pad.top + innerH - y(d.unique))} rx="2" fill="#047857" />
        {labelIndexes.has(i) && <text x={x + barW / 2} y={height - 8} textAnchor="middle" fontSize="10" fill="#94a3b8">{label(d.day)}</text>}
      </g>
    })}
  </svg>
}
