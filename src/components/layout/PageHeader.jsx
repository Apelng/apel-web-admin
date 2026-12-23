// eyebrow: small context line above the title (e.g. the website's name)
export function PageHeader({ title, eyebrow, subtitle, actions, tabs }) {
  return (
    <div className="bg-white/90 backdrop-blur border-b border-slate-200/80 lg:sticky lg:top-0 z-20">
      <div className="px-5 sm:px-8 py-4 flex items-center justify-between gap-4">
        <div className="min-w-0">
          {eyebrow && <p className="text-xs font-medium text-slate-400 truncate">{eyebrow}</p>}
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 leading-tight truncate">{title}</h1>
          {subtitle && <p className="text-[13px] text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
        {actions && <div className="flex items-center gap-2 flex-shrink-0">{actions}</div>}
      </div>
      {tabs && <div className="px-5 sm:px-8">{tabs}</div>}
    </div>
  )
}
