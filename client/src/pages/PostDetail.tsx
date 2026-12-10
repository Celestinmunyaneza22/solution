import { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import PostView from '../components/PostView'
import { countPostView, fetchPost, getApiError } from '../services/api'
import type { Post } from '../types'

export default function PostDetail() {
  const { id = '' } = useParams()
  const [post, setPost] = useState<Post | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    fetchPost(id)
      .then(item => {
        if (!alive) return
        setPost(item)
        const key = `wellnest-viewed-${id}`
        try {
          if (!sessionStorage.getItem(key)) { sessionStorage.setItem(key, '1'); void countPostView(id) }
        } catch { void countPostView(id) }
      })
      .catch(e => { if (alive) setError(getApiError(e)) })
    return () => { alive = false }
  }, [id])

  const back = <Link to="/learn" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:underline"><ArrowLeft size={16} /> All lessons</Link>

  if (error) return <>{back}<div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div></>
  if (!post) return <>{back}<p className="text-sm text-slate-400">Loading…</p></>
  return <PostView post={post} back={back} />
}
