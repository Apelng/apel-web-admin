import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SITES } from '@/lib/sites'
import { getPopups } from '@/lib/firestore'
import { PageHeader } from '@/components/layout/PageHeader'
import { FileText, Image, Globe, Users, Megaphone, Briefcase, ArrowUpRight } from 'lucide-react'
import { clsx } from 'clsx'

const sections = [
  { key: 'blog',    label: 'Blog',    icon: FileText },
  { key: 'gallery', label: 'Gallery', icon: Image },
  { key: 'clients', label: 'Clients', icon: Briefcase },
  { key: 'pages',   label: 'Pages',   icon: Globe },
  { key: 'team',    label: 'Team',    icon: Users },
  { key: 'popups',  label: 'Popups',  icon: Megaphone },
]

function PopupStatus({ status }) {
  if (!status) return <span className="h-4 w-28 rounded bg-slate-100 animate-pulse" />
  const live = status === 'live'
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={clsx('h-1.5 w-1.5 rounded-full', live ? 'bg-brand-500' : 'bg-slate-300')} />
      {live ? 'Popup is live' : 'No popup live'}
    </span>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  // siteId -> 'live' | 'none'   (absent = still loading, 'error' = couldn't check)
  const [popupStatus, setPopupStatus] = useState({})

  useEffect(() => {
    let cancelled = false
    SITES.filter(s => s.features.includes('popups')).forEach(async site => {
      let status = 'error'
      try {
        const list = await getPopups(site.id)
        status = list.some(p => p.active) ? 'live' : 'none'
      } catch { /* leave as 'error' */ }
      if (!cancelled) setPopupStatus(s => ({ ...s, [site.id]: status }))
    })
    return () => { cancelled = true }
  }, [])

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Manage content across all Apel websites" />

      <div className="px-5 sm:px-8 py-7 max-w-6xl">
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="text-sm font-semibold text-slate-900">Websites</h2>
          <span className="text-xs text-slate-400">{SITES.length} connected</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {SITES.map(site => {
            const status = popupStatus[site.id]
            return (
              <div
                key={site.id}
                className="bg-white rounded-xl border border-slate-200/80 shadow-card hover:shadow-hover transition-shadow flex flex-col"
              >
                <div className="p-5 pb-4">
                  {/* Fixed-height band so cards line up whatever shape each logo is. */}
                  <div className="h-16 flex items-center">
                    <img src={site.logo} alt={site.name} className="max-h-full max-w-full w-auto object-contain object-left" />
                  </div>
                  <a
                    href={`https://${site.domain}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-0.5 text-xs text-slate-400 hover:text-brand-700 transition-colors"
                  >
                    {site.domain}
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                </div>

                <div className="px-5 pb-5 flex flex-wrap gap-1.5">
                  {sections.filter(s => site.features.includes(s.key)).map(s => (
                    <button
                      key={s.key}
                      onClick={() => navigate(`/sites/${site.id}/${s.key}`)}
                      className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md border border-slate-200 text-xs font-medium text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                    >
                      <s.icon className="h-3.5 w-3.5 text-slate-400" />
                      {s.label}
                    </button>
                  ))}
                </div>

                {site.features.includes('popups') && status !== 'error' && (
                  <button
                    onClick={() => navigate(`/sites/${site.id}/popups`)}
                    className="mt-auto px-5 py-3 border-t border-slate-100 text-xs text-slate-500 text-left hover:bg-slate-50 rounded-b-xl transition-colors"
                  >
                    <PopupStatus status={status} />
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
