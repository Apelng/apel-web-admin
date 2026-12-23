import { useEffect, useState } from 'react'
import { NavLink, useParams } from 'react-router-dom'
import { clsx } from 'clsx'
import { SITES } from '@/lib/sites'
import { useAuth } from '@/context/AuthContext'
import {
  LayoutDashboard, Image, FileText, Users, Settings,
  LogOut, ChevronRight, Globe, Megaphone, X, Briefcase,
} from 'lucide-react'

export const LOGO = 'https://res.cloudinary.com/dfbyxhi5n/image/upload/v1780271656/favicon_cpxutb.png'

const siteNav = [
  { to: 'blog',    label: 'Blog',    icon: FileText,  feature: 'blog' },
  { to: 'gallery', label: 'Gallery', icon: Image,     feature: 'gallery' },
  { to: 'clients', label: 'Clients', icon: Briefcase, feature: 'clients' },
  { to: 'pages',   label: 'Pages',   icon: Globe,     feature: 'pages' },
  { to: 'team',    label: 'Team',    icon: Users,     feature: 'team' },
  { to: 'popups',  label: 'Popups',  icon: Megaphone, feature: 'popups' },
]

const linkClass = ({ isActive }) => clsx(
  'flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] font-medium transition-colors',
  isActive
    ? 'bg-slate-100 text-slate-900'
    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
)

function SiteSection({ site }) {
  const { siteId } = useParams()
  const isActive   = siteId === site.id
  const [open, setOpen] = useState(isActive)

  // Opening a site from the dashboard should reveal its menu.
  useEffect(() => { if (isActive) setOpen(true) }, [isActive])

  return (
    <div>
      <button
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className={clsx(
          'w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] font-medium transition-colors',
          isActive ? 'text-slate-900' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
        )}
      >
        <span className={clsx('h-5 w-5 rounded-md flex items-center justify-center flex-shrink-0', site.iconBg, site.iconText)}>
          <site.Icon className="h-3 w-3" />
        </span>
        <span className="flex-1 text-left truncate">{site.name}</span>
        <ChevronRight className={clsx('h-3.5 w-3.5 text-slate-300 transition-transform duration-200 flex-shrink-0', open && 'rotate-90')} />
      </button>

      {open && (
        <div className="mt-0.5 ml-[18px] pl-2.5 border-l border-slate-200 flex flex-col gap-0.5 py-0.5">
          {siteNav
            .filter(n => site.features.includes(n.feature))
            .map(n => (
              <NavLink key={n.to} to={`/sites/${site.id}/${n.to}`} className={linkClass}>
                <n.icon className="h-3.5 w-3.5 flex-shrink-0" />
                {n.label}
              </NavLink>
            ))}
        </div>
      )}
    </div>
  )
}

export function Sidebar({ open, onClose }) {
  const { logout, user } = useAuth()

  return (
    <>
      {/* Mobile: dimmed backdrop. Intentionally NOT clickable — the drawer closes with its X button. */}
      {open && <div className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden animate-fade-in" aria-hidden="true" />}

      <aside
        className={clsx(
          'fixed lg:sticky top-0 left-0 z-40 h-screen w-[256px] flex-shrink-0 flex flex-col',
          'bg-white border-r border-slate-200/80 transition-transform duration-200',
          open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Brand */}
        <div className="h-14 px-4 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src={LOGO} alt="Apel" className="h-7 w-7 object-contain flex-shrink-0" />
            <div className="min-w-0 leading-tight">
              <p className="text-sm font-semibold text-slate-900 tracking-tight">Apel Admin</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="lg:hidden p-1.5 -mr-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 pt-2 pb-3 flex flex-col gap-0.5 overflow-y-auto">
          <NavLink to="/dashboard" className={linkClass}>
            <LayoutDashboard className="h-4 w-4 flex-shrink-0" />
            Dashboard
          </NavLink>

          <p className="px-2.5 pt-6 pb-1.5 text-[11px] font-medium text-slate-400">Websites</p>

          <div className="flex flex-col gap-0.5">
            {SITES.map(site => <SiteSection key={site.id} site={site} />)}
          </div>

          <div className="mt-auto pt-4">
            <NavLink to="/settings" className={linkClass}>
              <Settings className="h-4 w-4 flex-shrink-0" />
              Settings
            </NavLink>
          </div>
        </nav>

        {/* Account */}
        <div className="p-3 border-t border-slate-200/80">
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            <div className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center text-[11px] font-semibold flex-shrink-0">
              {user?.email?.[0]?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0 leading-tight">
              <p className="text-xs font-medium text-slate-700 truncate">{user?.email}</p>
              <p className="text-[11px] text-slate-400">Administrator</p>
            </div>
            <button
              onClick={logout}
              title="Sign out"
              aria-label="Sign out"
              className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
