import { Eye, Image as ImageIcon, Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import { mediaUrl } from '../services/api'
import { categoryMeta, formatDate } from '../lib/postMeta'
import { parseYouTube, thumbnailUrl } from '../lib/youtube'
import type { Post } from '../types'

export function postCover(post: Post): string | null {
  if (post.coverImage) return mediaUrl(post.coverImage)
  if (post.images[0]) return mediaUrl(post.images[0])
  for (const video of post.videos) {
    const ref = parseYouTube(video)
    const thumb = ref ? thumbnailUrl(ref) : null
    if (thumb) return thumb
  }
  return null
}

export default function PostCard({ post, showViews = false }: { post: Post; showViews?: boolean }) {
  const meta = categoryMeta[post.category]
  const cover = postCover(post)
  const Icon = meta.icon
  return <Link to={`/learn/${post.id}`} className="surface-card group flex flex-col overflow-hidden p-0! transition hover:-translate-y-0.5 hover:shadow-lg">
    <div className="relative aspect-[16/9] overflow-hidden bg-slate-100">
      {cover
        ? <img src={cover} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        : <div className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${meta.tint} text-white`}><Icon size={46} strokeWidth={1.4} /></div>}
      {post.videos.length > 0 && <span className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-slate-950/75 px-3 py-1 text-xs font-semibold text-white"><Play size={12} fill="currentColor" /> {post.videos.length} video{post.videos.length > 1 ? 's' : ''}</span>}
    </div>
    <div className="flex flex-1 flex-col p-5">
      <span className={`badge self-start ${meta.badge}`}>{meta.label}</span>
      <h3 className="mt-3 font-display text-lg font-bold leading-snug text-slate-900">{post.title}</h3>
      {post.excerpt && <p className="mt-2 line-clamp-3 flex-1 text-sm leading-6 text-slate-500">{post.excerpt}</p>}
      <div className="mt-4 flex items-center gap-4 text-xs text-slate-400">
        <span>{formatDate(post.createdAt)}</span>
        {post.images.length > 0 && <span className="flex items-center gap-1"><ImageIcon size={13} /> {post.images.length}</span>}
        {showViews && <span className="flex items-center gap-1"><Eye size={13} /> {post.views}</span>}
      </div>
    </div>
  </Link>
}
