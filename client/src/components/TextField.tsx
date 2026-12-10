import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

type Props = {
  label: string
  type?: 'text' | 'email' | 'password'
  value: string
  onChange: (value: string) => void
  autoComplete?: string
  placeholder?: string
}

export default function TextField({ label, type = 'text', value, onChange, autoComplete, placeholder }: Props) {
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'
  return <label className="block">
    <span className="text-sm font-semibold text-slate-700">{label}</span>
    <div className="mt-2 flex items-center rounded-xl border border-slate-200 bg-slate-50 px-4 transition focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-100">
      <input
        className="w-full bg-transparent py-3 text-sm text-slate-900 outline-none"
        type={isPassword && visible ? 'text' : type}
        value={value}
        onChange={e => onChange(e.target.value)}
        autoComplete={autoComplete}
        placeholder={placeholder}
        required
      />
      {isPassword && <button type="button" onClick={() => setVisible(v => !v)} className="ml-2 text-slate-400 hover:text-slate-600" aria-label={visible ? 'Hide password' : 'Show password'}>
        {visible ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>}
    </div>
  </label>
}
