import { Building2, TrendingUp, ClipboardList, BarChart3, ShieldCheck } from 'lucide-react'

// logo: the company's logo, shown on the dashboard cards. The files live in
// public/logos/ — swap one there to update that company's logo.
// Icon / iconBg / iconText: the small tile used in the sidebar and Settings.
// features: which admin sections a site gets. Only Apel Group has a blog.
export const SITES = [
  {
    id:       'apel-group',
    name:     'Apel Group',
    domain:   'apel.com.ng',
    logo:     '/logos/apel-group.png',
    Icon:     Building2,
    iconBg:   'bg-slate-100',
    iconText: 'text-slate-700',
    features: ['blog', 'gallery', 'pages', 'team', 'popups'],
    // Where a published post lives on the live site (post id is appended).
    blogPostPath: '/blog-post.html?id=',
  },
  {
    id:       'wealth',
    name:     'Apel Wealth',
    domain:   'wealth.apel.com.ng',
    logo:     '/logos/wealth.png',
    Icon:     TrendingUp,
    iconBg:   'bg-emerald-50',
    iconText: 'text-emerald-600',
    features: ['gallery', 'pages', 'team', 'popups'],
  },
  {
    id:       'registrars',
    name:     'Apel Registrars',
    domain:   'registrars.apel.com.ng',
    logo:     '/logos/registrars.png',
    Icon:     ClipboardList,
    iconBg:   'bg-violet-50',
    iconText: 'text-violet-600',
    features: ['clients', 'pages', 'team', 'popups'],
  },
  {
    id:       'asset',
    name:     'Apel Asset',
    domain:   'asset.apel.com.ng',
    logo:     '/logos/asset.png',
    Icon:     BarChart3,
    iconBg:   'bg-amber-50',
    iconText: 'text-amber-600',
    features: ['gallery', 'pages', 'team', 'popups'],
  },
  {
    id:       'trust',
    name:     'Apel Trust',
    domain:   'trust.apel.com.ng',
    logo:     '/logos/trust.png',
    Icon:     ShieldCheck,
    iconBg:   'bg-rose-50',
    iconText: 'text-rose-600',
    features: ['gallery', 'pages', 'team', 'popups'],
  },
]

export function getSite(id) {
  return SITES.find(s => s.id === id)
}
