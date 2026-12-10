import type { ReactNode } from 'react'
import { ExternalLink } from 'lucide-react'
import PostContent from './PostContent'
import VideoEmbed from './VideoEmbed'
import { categoryMeta, formatDate } from '../lib/postMeta'
import { mediaUrl } from '../services/api'
import type { Post } from '../types'

/** The full lesson (used by the user's Learn page and by the admin preview). */
export default function PostView({ post, back, notice }: { post: Post; back: ReactNode; notice?: ReactNode }) {
  const meta = categoryMeta[post.category]
  const pictures = [post.coverImage, ...post.images].filter(Boolean)

  return <article className="mx-auto max-w-3xl">
    {back}
    {notice}
    <span className={`badge ${meta.badge}`}>{meta.label}</span>
    <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl">{post.title}</h1>
    <p className="mt-3 text-sm text-slate-400">{formatDate(post.createdAt)}</p>
    {post.excerpt && <p className="mt-5 text-lg leading-8 text-slate-600">{post.excerpt}</p>}

    {pictures.length > 0 && (
      <div className={`mt-8 grid gap-3 ${pictures.length === 1 ? '' : 'sm:grid-cols-2'}`}>
        {pictures.map((src, i) => (
          <a key={`${src}-${i}`} href={mediaUrl(src)} target="_blank" rel="noopener noreferrer" className={`overflow-hidden rounded-2xl bg-slate-100 ${i === 0 && pictures.length % 2 === 1 ? 'sm:col-span-2' : ''}`}>
            <img src={mediaUrl(src)} alt={i === 0 ? post.title : `${post.title}, picture ${i + 1}`} className="h-full w-full object-cover" loading="lazy" />
          </a>
        ))}
      </div>
    )}

    {post.content && <div className="mt-8"><PostContent text={post.content} /></div>}

    {post.videos.length > 0 && (
      <section className="mt-10">
        <h2 className="font-display text-xl font-bold text-slate-900">Watch and practise</h2>
        <div className="mt-4 space-y-6">{post.videos.map((v, i) => <VideoEmbed key={`${v}-${i}`} url={v} title={`${post.title}, video ${i + 1}`} />)}</div>
      </section>
    )}

    {post.links.length > 0 && (
      <section className="mt-10">
        <h2 className="font-display text-xl font-bold text-slate-900">Useful links</h2>
        <ul className="mt-4 space-y-2">{post.links.map(l => (
          <li key={l.url}><a href={l.url} target="_blank" rel="noopener noreferrer" className="surface-card flex items-center justify-between gap-3 py-3.5! text-sm font-semibold text-emerald-800 hover:border-emerald-300">{l.label}<ExternalLink size={15} /></a></li>
        ))}</ul>
      </section>
    )}

    <p className="mt-12 rounded-2xl bg-amber-50 p-4 text-xs leading-6 text-amber-800">General education only. Stop if you feel pain, dizziness or unusual shortness of breath, and ask a doctor or qualified coach before starting a new programme if you have a health condition.</p>
  </article>
}
