import { PageHeader } from '@/components/layout/PageHeader'
import { Card, CardHeader, CardBody } from '@/components/ui/Card'
import { SITES } from '@/lib/sites'
import { ArrowUpRight } from 'lucide-react'
import { clsx } from 'clsx'

const FEATURE_LABELS = { blog: 'Blog', gallery: 'Gallery', pages: 'Pages', team: 'Team', popups: 'Popups' }

function Code({ children }) {
  return (
    <pre className="bg-slate-900 text-slate-100 rounded-lg px-4 py-3 text-xs leading-relaxed overflow-auto whitespace-pre-wrap">{children}</pre>
  )
}

const Inline = ({ children }) => (
  <code className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded text-[12px]">{children}</code>
)

export default function Settings() {
  return (
    <div>
      <PageHeader title="Settings" subtitle="Websites and how they connect to this admin" />

      <div className="px-5 sm:px-8 py-7 max-w-3xl flex flex-col gap-5">
        <Card>
          <CardHeader>
            <h2 className="text-sm font-semibold text-slate-900">Managed websites</h2>
          </CardHeader>
          <div className="divide-y divide-slate-100">
            {SITES.map(site => (
              <div key={site.id} className="flex items-center gap-3 px-5 py-3.5">
                <div className={clsx('h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0', site.iconBg, site.iconText)}>
                  <site.Icon className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900">{site.name}</p>
                  <p className="text-xs text-slate-400">
                    <Inline>{site.id}</Inline>
                    <span className="mx-1.5">·</span>
                    {site.features.map(f => FEATURE_LABELS[f]).join(' · ')}
                  </p>
                </div>
                <a
                  href={`https://${site.domain}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-xs text-slate-500 hover:text-brand-700 transition-colors"
                >
                  {site.domain}
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-sm font-semibold text-slate-900">Connect a website</h2>
          </CardHeader>
          <CardBody className="text-sm text-slate-600 flex flex-col gap-5 leading-relaxed">
            <div className="flex flex-col gap-2">
              <p className="font-medium text-slate-900">Popups</p>
              <p>
                Copy <Inline>site-snippets/apel-popup.js</Inline> to the website as <Inline>js/apel-popup.js</Inline>,
                then add this before <Inline>&lt;/body&gt;</Inline> on the home page. Nothing else is hardcoded — the
                image, link, delay and on/off all come from here.
              </p>
              <Code>{`<script src="js/apel-popup.js" data-site="SITE_ID" defer></script>`}</Code>
            </div>

            <div className="flex flex-col gap-2">
              <p className="font-medium text-slate-900">Blog</p>
              <p>
                Only Apel Group has a blog. Whatever you publish under Apel Group → Blog appears on{' '}
                <Inline>apel.com.ng/blog.html</Inline> automatically. The website reads it from{' '}
                <Inline>sites/apel-group/blog</Inline> through <Inline>js/apel-blog.js</Inline>.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <p className="font-medium text-slate-900">Gallery and team</p>
              <p>
                Use the matching file in <Inline>site-snippets/</Inline> (<Inline>firebase-gallery.js</Inline>,{' '}
                <Inline>firebase-team.js</Inline>). Each reads from <Inline>sites/SITE_ID/…</Inline> in Firestore.
              </p>
            </div>

            <div>
              <p className="mb-2">
                <Inline>SITE_ID</Inline> is one of:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SITES.map(s => <Inline key={s.id}>{s.id}</Inline>)}
              </div>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  )
}
