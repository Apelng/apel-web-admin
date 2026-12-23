import { clsx } from 'clsx'

const variants = {
  primary:   'bg-slate-900 text-white hover:bg-slate-700 active:bg-slate-800',
  secondary: 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:border-slate-300',
  danger:    'bg-red-600 text-white hover:bg-red-700',
  ghost:     'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  soft:      'bg-slate-100 text-slate-700 hover:bg-slate-200',
}

const sizes = {
  xs: 'h-7  px-2.5 text-xs   rounded-md gap-1.5',
  sm: 'h-8  px-3   text-[13px] rounded-lg gap-1.5',
  md: 'h-9  px-3.5 text-sm   rounded-lg gap-2',
  lg: 'h-10 px-5   text-sm   rounded-lg gap-2',
}

export function Button({ children, variant = 'primary', size = 'md', className, loading, ...props }) {
  return (
    <button
      {...props}
      disabled={loading || props.disabled}
      className={clsx(
        'inline-flex items-center justify-center whitespace-nowrap font-medium transition-colors duration-150',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        sizes[size],
        variants[variant],
        className
      )}
    >
      {loading && (
        <svg className="animate-spin h-3.5 w-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
        </svg>
      )}
      {children}
    </button>
  )
}
