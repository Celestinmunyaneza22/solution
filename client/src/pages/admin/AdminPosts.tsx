import { useEffect, useState } from 'react'
import { Eye, EyeOff, Pencil, Plus, ScanEye, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { categoryMeta, formatDate } from '../../lib/postMeta'
import { deleteAdminPost, fetchAdminPosts, saveAdminPost } from '../../services/adminApi'
import { getApiError } from '../../services/api'
import type { Post } from '../../types'

export default function AdminPosts() {
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    fetchAdminPosts()
      .then(items => { if (alive) setPosts(items) })
      .catch(e => { if (alive) setError(getApiError(e)) })
    return () => { alive = false }
  }, [])

  const togglePublished = async (post: Post) => {
    setBusy(post.id); setError('')
    try {
      const saved = await saveAdminPost(post.id, {
        title: post.title, category: post.category, excerpt: post.excerpt, content: post.content,
        coverImage: post.coverImage, images: post.images, videos: post.videos, links: post.links,
        published: !post.published,
      })
      setPosts(list => (list ?? []).map(p => (p.id === saved.id ? saved : p)))
    } catch (e) { setError(getApiError(e)) } finally { setBusy(null) }
  }

  const remove = async (post: Post) => {
    if (!window.confirm(`Delete “${post.title}”? This cannot be undone.`)) return
    setBusy(post.id); setError('')
    try {
      await deleteAdminPost(post.id)
      setPosts(list => (list ?? []).filter(p => p.id !== post.id))
    } catch (e) { setError(getApiError(e)) } finally { setBusy(null) }
  }

  return <div>
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-slate-500">Posts you publish appear in <b>Learn</b> for every logged-in user. Drafts stay private.</p>
      <Link to="/admin/posts/new" className="btn-primary"><Plus size={16} /> New post</Link>
    </div>

    {error && <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
    {posts === null && !error && <p className="text-sm text-slate-400">Loading posts…</p>}
    {posts !== null && posts.length === 0 && <div className="empty-state"><p className="font-semibold text-slate-700">You have not written any post yet</p><p className="mt-1 text-sm text-slate-500">Create a lesson with pictures and YouTube videos about an exercise, a sport or healthy eating.</p></div>}

    {posts !== null && posts.length > 0 && <ul className="space-y-3">
      {posts.map(post => {
        const meta = categoryMeta[post.category]
        return <li key={post.id} className="surface-card flex flex-wrap items-center gap-4 py-4!">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`badge ${meta.badge}`}>{meta.label}</span>
              <span className={`badge ${post.published ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{post.published ? 'Published' : 'Draft'}</span>
            </div>
            <p className="mt-2 truncate font-display text-base font-bold text-slate-900">{post.title}</p>
            <p className="mt-1 text-xs text-slate-400">{formatDate(post.createdAt)} · {post.views} views · {post.images.length + (post.coverImage ? 1 : 0)} pictures · {post.videos.length} videos</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => togglePublished(post)} disabled={busy === post.id} className="btn-secondary px-3! py-2! text-xs">{post.published ? <><EyeOff size={14} /> Unpublish</> : <><Eye size={14} /> Publish</>}</button>
            <Link to={`/admin/posts/${post.id}/preview`} className="btn-secondary px-3! py-2! text-xs"><ScanEye size={14} /> Preview</Link>
            <Link to={`/admin/posts/${post.id}`} className="btn-secondary px-3! py-2! text-xs"><Pencil size={14} /> Edit</Link>
            <button onClick={() => remove(post)} disabled={busy === post.id} className="btn-danger px-3! py-2! text-xs"><Trash2 size={14} /> Delete</button>
          </div>
        </li>
      })}
    </ul>}
  </div>
}
