import { clsx } from 'clsx'
import { forwardRef } from 'react'

const base    = 'w-full rounded-lg border px-3 py-2 text-sm bg-white text-slate-900 outline-none transition-colors duration-150 placeholder:text-slate-400'
const normal  = 'border-slate-200 hover:border-slate-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10'
const errored = 'border-red-300 focus:border-red-500 focus:ring-4 focus:ring-red-500/10'

function Field({ label, hint, error, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="field-label">
          {label}
          {hint && <span className="field-hint ml-1.5">{hint}</span>}
        </label>
      )}
      {children}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  )
}

export const Input = forwardRef(function Input({ label, hint, error, className, ...props }, ref) {
  return (
    <Field label={label} hint={hint} error={error}>
      <input ref={ref} {...props} className={clsx(base, error ? errored : normal, className)} />
    </Field>
  )
})

export const Textarea = forwardRef(function Textarea({ label, hint, error, className, ...props }, ref) {
  return (
    <Field label={label} hint={hint} error={error}>
      <textarea ref={ref} {...props} className={clsx(base, 'resize-y', error ? errored : normal, className)} />
    </Field>
  )
})

export const Select = forwardRef(function Select({ label, hint, error, children, className, ...props }, ref) {
  return (
    <Field label={label} hint={hint} error={error}>
      <select ref={ref} {...props} className={clsx(base, error ? errored : normal, 'cursor-pointer', className)}>
        {children}
      </select>
    </Field>
  )
})
