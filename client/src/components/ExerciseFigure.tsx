import type { Pose } from '../data/guides'

const BODY = '#059669'
const LIMB = '#334155'

function path(points: [number, number][]): string {
  return points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x} ${y}`).join(' ')
}

function headPosition(pose: Pose): [number, number] {
  const [[sx, sy], [hx, hy]] = pose.spine
  const length = Math.hypot(sx - hx, sy - hy) || 1
  return [sx + ((sx - hx) / length) * 11.5, sy + ((sy - hy) / length) * 11.5]
}

function PoseDrawing({ pose, x }: { pose: Pose; x: number }) {
  const [headX, headY] = headPosition(pose)
  return (
    <g transform={`translate(${x} 0)`}>
      <line x1="4" y1="91" x2="116" y2="91" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" strokeDasharray="1 5" />
      {pose.limbs.map((limb, i) => (
        <path key={i} d={path(limb)} fill="none" stroke={LIMB} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      ))}
      <path d={path(pose.spine)} fill="none" stroke={BODY} strokeWidth="7" strokeLinecap="round" />
      <circle cx={headX} cy={headY} r="7.5" fill="#ecfdf5" stroke={BODY} strokeWidth="2.5" />
    </g>
  )
}

/** Draws one or two stick-figure poses (start and finish) for an exercise. */
export default function ExerciseFigure({ poses, name }: { poses: Pose[]; name: string }) {
  const two = poses.length > 1
  return (
    <figure className="rounded-2xl bg-emerald-50/70 px-3 pb-3 pt-4">
      <svg viewBox={two ? '0 0 260 100' : '0 0 120 100'} role="img" aria-label={`${name}: ${poses.map(p => p.label).join(', then ')}`} className="mx-auto h-auto w-full max-w-[340px]">
        <PoseDrawing pose={poses[0]} x={0} />
        {two && <>
          <path d="M118 48 L142 48 M134 41 L142 48 L134 55" fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <PoseDrawing pose={poses[1]} x={140} />
        </>}
      </svg>
      <figcaption className={`mt-2 grid text-center text-xs font-semibold text-slate-500 ${two ? 'grid-cols-2' : ''}`}>
        {poses.map(p => <span key={p.label}>{p.label}</span>)}
      </figcaption>
    </figure>
  )
}
