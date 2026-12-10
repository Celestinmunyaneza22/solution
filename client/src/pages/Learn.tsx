import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeading from '../components/PageHeading'
import PostCard from '../components/PostCard'
import { categoryList, categoryMeta } from '../lib/postMeta'
import { fetchPosts, getApiError } from '../services/api'
import type { Post, PostCategory } from '../types'

export default function Learn() {
  const [filter, setFilter] = useState<PostCategory | 'all'>('all')
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    fetchPosts()
      .then(items => { if (alive) setPosts(items) })
      .catch(e => { if (alive) setError(getApiError(e)) })
    return () => { alive = false }
  }, [])

  const visible = (posts ?? []).filter(p => filter === 'all' || p.category === filter)

  return <>
    <PageHeading eyebrow="LEARN & PRACTISE" title="Exercise, sport and nutrition lessons" description="Tips, pictures and videos shared by your coach: how to practise physical exercises and sports, and how to eat complete, balanced meals." />

    <div className="mb-7 flex flex-wrap gap-2" role="group" aria-label="Filter posts by category">
      {(['all', ...categoryList] as const).map(key => (
        <button key={key} onClick={() => setFilter(key)} aria-pressed={filter === key}
          className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${filter === key ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-400'}`}>
          {key === 'all' ? 'All' : categoryMeta[key].label}
        </button>
      ))}
    </div>

    {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
    {!error && posts === null && <p className="text-sm text-slate-400">Loading posts…</p>}
    {posts !== null && visible.length === 0 && (
      <div className="empty-state">
        <p className="font-semibold text-slate-700">No posts here yet</p>
        <p className="mt-1 text-sm text-slate-500">New lessons will appear soon. Meanwhile, open the <Link to="/activity" className="font-semibold text-emerald-700 underline">Activity guide</Link> or the <Link to="/nutrition" className="font-semibold text-emerald-700 underline">Nutrition guide</Link>.</p>
      </div>
    )}
    {visible.length > 0 && <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">{visible.map(p => <PostCard key={p.id} post={p} />)}</div>}
  </>
}
