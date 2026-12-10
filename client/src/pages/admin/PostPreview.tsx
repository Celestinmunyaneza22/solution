import { useEffect, useState } from 'react'
import { ArrowLeft, Pencil } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import PostView from '../../components/PostView'
import { fetchAdminPost } from '../../services/adminApi'
import { getApiError } from '../../services/api'
import type { Post } from '../../types'

export default function PostPreview() {
  const { id = '' } = useParams()
  const [post, setPost] = useState<Post | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    fetchAdminPost(id)
      .then(p => { if (alive) setPost(p) })
      .catch(e => { if (alive) setError(getApiError(e)) })
    return () => { alive = false }
  }, [id])

  const back = <Link to="/admin/posts" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:underline"><ArrowLeft size={16} /> Back to posts</Link>
  if (error) return <>{back}<div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div></>
  if (!post) return <>{back}<p className="text-sm text-slate-400">Loading…</p></>

  return <PostView post={post} back={back} notice={
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
      <span><b>Preview.</b> {post.published ? 'This is how users see the published post.' : 'This post is a draft: users cannot see it yet.'}</span>
      <Link to={`/admin/posts/${post.id}`} className="btn-secondary px-3! py-2! text-xs"><Pencil size={13} /> Edit</Link>
    </div>
  } />
}
