import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { ArrowLeft, Check, ImagePlus, LoaderCircle, Plus, Save, Trash2, X } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { categoryList, categoryMeta } from '../../lib/postMeta'
import { parseYouTube } from '../../lib/youtube'
import { fetchAdminPost, saveAdminPost, uploadPicture } from '../../services/adminApi'
import { getApiError, mediaUrl } from '../../services/api'
import type { PostCategory, PostInput, PostLink } from '../../types'

const MAX_BYTES = 3 * 1024 * 1024

const emptyForm: PostInput = {
  title: '', category: 'exercise', excerpt: '', content: '', coverImage: '',
  images: [], videos: [], links: [], published: false,
}

const field = 'mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100'

export default function PostEditor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState<PostInput>(emptyForm)
  const [loaded, setLoaded] = useState(!id)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const coverInput = useRef<HTMLInputElement>(null)
  const galleryInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!id) return
    let alive = true
    fetchAdminPost(id)
      .then(post => {
        if (!alive) return
        setForm({
          title: post.title, category: post.category, excerpt: post.excerpt, content: post.content,
          coverImage: post.coverImage, images: post.images, videos: post.videos, links: post.links, published: post.published,
        })
        setLoaded(true)
      })
      .catch(e => { if (alive) setError(getApiError(e)) })
    return () => { alive = false }
  }, [id])

  const set = <K extends keyof PostInput>(key: K, value: PostInput[K]) => setForm(f => ({ ...f, [key]: value }))

  const upload = async (files: FileList | null, target: 'cover' | 'gallery') => {
    if (!files || files.length === 0) return
    setError(''); setUploading(true)
    try {
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) throw new Error(`“${file.name}” is not a picture.`)
        if (file.size > MAX_BYTES) throw new Error(`“${file.name}” is larger than 3 MB. Choose a smaller picture.`)
        const url = await uploadPicture(file)
        if (target === 'cover') set('coverImage', url)
        else setForm(f => ({ ...f, images: [...f.images, url].slice(0, 12) }))
      }
    } catch (e) { setError(getApiError(e)) } finally {
      setUploading(false)
      if (coverInput.current) coverInput.current.value = ''
      if (galleryInput.current) galleryInput.current.value = ''
    }
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    if (form.title.trim().length < 3) return setError('Please write a title (at least 3 characters).')
    setSaving(true)
    try {
      await saveAdminPost(id ?? null, {
        ...form,
        videos: form.videos.map(v => v.trim()).filter(Boolean),
        links: form.links.filter(l => l.label.trim() || l.url.trim()),
      })
      navigate('/admin/posts')
    } catch (e) { setError(getApiError(e)); setSaving(false) }
  }

  if (!loaded) return error
    ? <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
    : <p className="text-sm text-slate-400">Loading post…</p>

  const updateLink = (index: number, patch: Partial<PostLink>) =>
    set('links', form.links.map((l, i) => (i === index ? { ...l, ...patch } : l)))

  return <form onSubmit={submit} className="mx-auto max-w-3xl space-y-6">
    <Link to="/admin/posts" className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:underline"><ArrowLeft size={16} /> Back to posts</Link>
    <h2 className="font-display text-2xl font-extrabold text-slate-900">{id ? 'Edit post' : 'New post'}</h2>

    <section className="surface-card space-y-5">
      <label className="block"><span className="text-sm font-semibold text-slate-700">Title</span>
        <input className={field} value={form.title} onChange={e => set('title', e.target.value)} maxLength={120} placeholder="e.g. How to do a perfect push-up" required /></label>

      <div>
        <span className="text-sm font-semibold text-slate-700">Category</span>
        <div className="mt-2 flex flex-wrap gap-2">
          {categoryList.map((key: PostCategory) => {
            const Icon = categoryMeta[key].icon
            return <button type="button" key={key} onClick={() => set('category', key)} aria-pressed={form.category === key}
              className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${form.category === key ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-400'}`}>
              <Icon size={16} /> {categoryMeta[key].label}
            </button>
          })}
        </div>
      </div>

      <label className="block"><span className="text-sm font-semibold text-slate-700">Short summary <span className="font-normal text-slate-400">(shown on the card, up to 300 characters)</span></span>
        <textarea className={field} rows={2} maxLength={300} value={form.excerpt} onChange={e => set('excerpt', e.target.value)} /></label>

      <label className="block"><span className="text-sm font-semibold text-slate-700">Lesson text</span>
        <textarea className={`${field} font-mono`} rows={10} maxLength={20000} value={form.content} onChange={e => set('content', e.target.value)}
          placeholder={'Write the steps here.\n\nLeave a blank line to start a new paragraph.\n\n## A small heading\n\n- Start a line with a dash for a bullet point\n- Another bullet point'} /></label>
    </section>

    <section className="surface-card space-y-5">
      <div><h3 className="font-display text-lg font-bold text-slate-900">Pictures</h3>
        <p className="mt-1 text-xs text-slate-500">JPG, PNG, WEBP or GIF, up to 3 MB each. Show the exercise position, the sport technique or the meal.</p></div>

      <div>
        <p className="text-sm font-semibold text-slate-700">Cover picture</p>
        {form.coverImage ? (
          <div className="relative mt-2 inline-block">
            <img src={mediaUrl(form.coverImage)} alt="Cover preview" className="h-36 rounded-xl object-cover" />
            <button type="button" onClick={() => set('coverImage', '')} className="absolute right-2 top-2 rounded-full bg-slate-950/70 p-1.5 text-white" aria-label="Remove cover picture"><X size={14} /></button>
          </div>
        ) : (
          <button type="button" onClick={() => coverInput.current?.click()} disabled={uploading} className="btn-secondary mt-2"><ImagePlus size={16} /> Choose cover picture</button>
        )}
        <input ref={coverInput} type="file" accept="image/*" className="hidden" onChange={(e: ChangeEvent<HTMLInputElement>) => void upload(e.target.files, 'cover')} />
        <label className="mt-3 block"><span className="text-xs text-slate-500">…or paste the link of a picture</span>
          <input className={field} value={form.coverImage.startsWith('/media/') ? '' : form.coverImage} onChange={e => set('coverImage', e.target.value)} placeholder="https://…" /></label>
      </div>

      <div>
        <p className="text-sm font-semibold text-slate-700">More pictures <span className="font-normal text-slate-400">({form.images.length}/12)</span></p>
        <div className="mt-2 flex flex-wrap gap-3">
          {form.images.map((src, i) => (
            <div key={`${src}-${i}`} className="relative">
              <img src={mediaUrl(src)} alt={`Picture ${i + 1}`} className="h-24 w-24 rounded-xl object-cover" />
              <button type="button" onClick={() => set('images', form.images.filter((_, j) => j !== i))} className="absolute right-1.5 top-1.5 rounded-full bg-slate-950/70 p-1 text-white" aria-label={`Remove picture ${i + 1}`}><X size={12} /></button>
            </div>
          ))}
          {form.images.length < 12 && <button type="button" onClick={() => galleryInput.current?.click()} disabled={uploading} className="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-slate-200 text-xs font-semibold text-slate-500 hover:border-emerald-400 hover:text-emerald-700">
            {uploading ? <LoaderCircle size={18} className="animate-spin" /> : <ImagePlus size={18} />} Add
          </button>}
        </div>
        <input ref={galleryInput} type="file" accept="image/*" multiple className="hidden" onChange={(e: ChangeEvent<HTMLInputElement>) => void upload(e.target.files, 'gallery')} />
      </div>
    </section>

    <section className="surface-card space-y-4">
      <div><h3 className="font-display text-lg font-bold text-slate-900">YouTube videos</h3>
        <p className="mt-1 text-xs text-slate-500">Paste a YouTube video or playlist link. It is shown inside the lesson so users can watch and practise.</p></div>
      {form.videos.map((video, i) => {
        const ref = video.trim() ? parseYouTube(video) : null
        return <div key={i}>
          <div className="flex gap-2">
            <input className={`${field} mt-0!`} value={video} onChange={e => set('videos', form.videos.map((v, j) => (j === i ? e.target.value : v)))} placeholder="https://www.youtube.com/watch?v=…" />
            <button type="button" onClick={() => set('videos', form.videos.filter((_, j) => j !== i))} className="btn-danger shrink-0 px-3!" aria-label="Remove this video"><Trash2 size={15} /></button>
          </div>
          {video.trim() && <p className={`mt-1.5 flex items-center gap-1.5 text-xs font-semibold ${ref ? 'text-emerald-700' : 'text-red-600'}`}>
            {ref ? <><Check size={13} /> {ref.kind === 'video' ? 'Valid YouTube video' : 'Valid YouTube playlist'}</> : 'This does not look like a YouTube link.'}
          </p>}
        </div>
      })}
      {form.videos.length < 8 && <button type="button" onClick={() => set('videos', [...form.videos, ''])} className="btn-secondary"><Plus size={15} /> Add YouTube link</button>}
    </section>

    <section className="surface-card space-y-4">
      <div><h3 className="font-display text-lg font-bold text-slate-900">Useful links</h3>
        <p className="mt-1 text-xs text-slate-500">Articles, guides or other websites (http or https).</p></div>
      {form.links.map((link, i) => (
        <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
          <input className={`${field} mt-0!`} value={link.label} onChange={e => updateLink(i, { label: e.target.value })} placeholder="Label" maxLength={60} />
          <input className={`${field} mt-0!`} value={link.url} onChange={e => updateLink(i, { url: e.target.value })} placeholder="https://…" />
          <button type="button" onClick={() => set('links', form.links.filter((_, j) => j !== i))} className="btn-danger px-3!" aria-label="Remove this link"><Trash2 size={15} /></button>
        </div>
      ))}
      {form.links.length < 10 && <button type="button" onClick={() => set('links', [...form.links, { label: '', url: '' }])} className="btn-secondary"><Plus size={15} /> Add link</button>}
    </section>

    {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

    <div className="surface-card flex flex-wrap items-center justify-between gap-4">
      <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-slate-700">
        <input type="checkbox" className="h-5 w-5 accent-emerald-600" checked={form.published} onChange={e => set('published', e.target.checked)} />
        Published <span className="font-normal text-slate-400">(visible to all logged-in users)</span>
      </label>
      <button type="submit" disabled={saving || uploading} className="btn-primary">
        {saving ? <><LoaderCircle size={16} className="animate-spin" /> Saving…</> : <><Save size={16} /> {id ? 'Save changes' : 'Save post'}</>}
      </button>
    </div>
  </form>
}
