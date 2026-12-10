import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import PostCard from './PostCard'
import { fetchPosts } from '../services/api'
import type { Post, PostCategory } from '../types'

/** The latest posts written by the admin for one category (hidden if the list cannot be loaded). */
export default function LatestPosts({ category, title }: { category: PostCategory; title: string }) {
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let alive = true
    fetchPosts(category)
      .then(items => { if (alive) setPosts(items.slice(0, 3)) })
      .catch(() => { if (alive) setFailed(true) })
    return () => { alive = false }
  }, [category])

  if (failed) return null
  return <section className="mt-10">
    <div className="mb-5 flex items-end justify-between gap-4">
      <div><p className="section-kicker">FROM YOUR COACH</p><h2 className="section-title">{title}</h2></div>
      <Link to="/learn" className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:underline">All posts <ArrowRight size={15} /></Link>
    </div>
    {posts === null && <p className="text-sm text-slate-400">Loading posts…</p>}
    {posts !== null && posts.length === 0 && <div className="empty-state text-sm text-slate-500">No posts in this category yet. New tips and videos will appear here.</div>}
    {posts !== null && posts.length > 0 && <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{posts.map(p => <PostCard key={p.id} post={p} />)}</div>}
  </section>
}
