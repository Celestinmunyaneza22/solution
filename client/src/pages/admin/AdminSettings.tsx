import { useEffect, useState } from 'react'
import { UserPlus } from 'lucide-react'
import { fetchAdminSettings, saveAdminSettings } from '../../services/adminApi'
import { getApiError } from '../../services/api'

export default function AdminSettings() {
  const [open, setOpen] = useState<boolean | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let alive = true
    fetchAdminSettings()
      .then(s => { if (alive) setOpen(s.registrationOpen) })
      .catch(e => { if (alive) setError(getApiError(e)) })
    return () => { alive = false }
  }, [])

  const toggle = async () => {
    if (open === null) return
    setBusy(true); setError(''); setNotice('')
    try {
      const saved = await saveAdminSettings({ registrationOpen: !open })
      setOpen(saved.registrationOpen)
      setNotice(saved.registrationOpen ? 'Registration is open.' : 'Registration is closed. Only you can create accounts now.')
    } catch (e) { setError(getApiError(e)) } finally { setBusy(false) }
  }

  return <div className="max-w-2xl">
    <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900">Settings<span className="text-emerald-500">.</span></h1>
    <p className="mt-2 text-sm text-slate-500">System-wide options.</p>

    {error && <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
    {notice && <div role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}

    <section className="surface-card mt-6 flex flex-wrap items-center justify-between gap-5">
      <div className="flex gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><UserPlus size={20} /></span>
        <div><h2 className="font-bold text-slate-900">Allow new registrations</h2>
          <p className="mt-1 text-sm leading-6 text-slate-500">When closed, visitors cannot create an account themselves. You can still create accounts in <b>Users</b>.</p></div>
      </div>
      {open === null ? <span className="text-sm text-slate-400">Loading…</span> : (
        <button role="switch" aria-checked={open} aria-label="Allow new registrations" disabled={busy} onClick={() => void toggle()}
          className={`relative h-8 w-14 shrink-0 rounded-full transition ${open ? 'bg-emerald-600' : 'bg-slate-300'}`}>
          <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${open ? 'left-7' : 'left-1'}`} />
        </button>
      )}
    </section>
  </div>
}
