import { clsx } from 'clsx'

// A quiet pill with a status dot — reads clearly without shouting.
const variants = {
  published: { pill: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' },
  live:      { pill: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' },
  draft:     { pill: 'bg-amber-50 text-amber-700',     dot: 'bg-amber-500'   },
  archived:  { pill: 'bg-slate-100 text-slate-500',    dot: 'bg-slate-400'   },
  default:   { pill: 'bg-slate-100 text-slate-600',    dot: 'bg-slate-400'   },
}

export function Badge({ children, variant = 'default', className }) {
  const v = variants[variant] ?? variants.default
  return (
    <span className={clsx(
      'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium capitalize',
      v.pill,
      className
    )}>
      <span className={clsx('h-1.5 w-1.5 rounded-full', v.dot)} />
      {children}
    </span>
  )
}
