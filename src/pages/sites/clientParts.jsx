import { useState } from 'react'
import { clsx } from 'clsx'
import { initials, DOC_CATEGORIES } from '@/lib/clientDocs'
import { Select, Input } from '@/components/ui/Input'

export function Spinner({ className = 'h-5 w-5' }) {
  return (
    <svg className={clsx('animate-spin', className)} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
    </svg>
  )
}

// The company's logo, or its initials when there is none (or the image will not load).
export function ClientLogo({ client, className = 'h-10 w-10', rounded = 'rounded-lg' }) {
  const [broken, setBroken] = useState(false)
  const show = client?.logo && !broken
  return (
    <div className={clsx(
      'flex-shrink-0 flex items-center justify-center overflow-hidden border border-slate-200/80',
      show ? 'bg-white p-1' : 'bg-brand-50 text-brand-700 text-xs font-semibold',
      rounded, className
    )}>
      {show
        ? <img src={client.logo} alt="" className="max-h-full max-w-full object-contain" onError={() => setBroken(true)} />
        : initials(client?.name)}
    </div>
  )
}

// A category picker: the standard categories, any this client already uses, or "Other…" to type a new one.
export function CategoryField({ value, onChange, extra = [], label = 'Category' }) {
  const options = [...DOC_CATEGORIES, ...extra.filter(c => c && !DOC_CATEGORIES.includes(c))]
  const [typing, setTyping] = useState(false)
  const custom = typing || !options.includes(value)

  return (
    <div className="flex flex-col gap-2">
      <Select
        label={label}
        value={custom ? '__other__' : value}
        onChange={e => {
          if (e.target.value === '__other__') { setTyping(true); onChange('') }
          else { setTyping(false); onChange(e.target.value) }
        }}
      >
        {options.map(c => <option key={c} value={c}>{c}</option>)}
        <option value="__other__">Other…</option>
      </Select>
      {custom && (
        <Input
          aria-label="New category name"
          placeholder="Type the category name, e.g. Dividend Calendar"
          value={value}
          onChange={e => onChange(e.target.value)}
          autoFocus
        />
      )}
    </div>
  )
}
