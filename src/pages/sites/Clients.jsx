import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getClients, getAllClientDocs, createClient, updateClient, deleteClient, importClients } from '@/lib/firestore'
import { CLIENT_SEEDS } from '@/lib/clientSeeds'
import { slugify } from '@/lib/clientDocs'
import { getSite } from '@/lib/sites'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Switch } from '@/components/ui/Switch'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { useToast } from '@/components/ui/Toast'
import { ConfirmModal } from '@/components/ui/ConfirmModal'
import { ClientLogo } from './clientParts'
import { Plus, Search, Pencil, Trash2, X, Check, Briefcase, ExternalLink, Download, Info } from 'lucide-react'

// ─── Add client ───────────────────────────────────────────────────────────────

function AddClientModal({ siteId, onClose, onCreated }) {
  const [name, setName]       = useState('')
  const [slug, setSlug]       = useState('')
  const [slugEdited, setEdited] = useState(false)
  const [saving, setSaving]   = useState(false)
  const [error, setError]     = useState('')
  const site = getSite(siteId)

  function changeName(v) {
    setName(v)
    if (!slugEdited) setSlug(slugify(v))
    setError('')
  }

  async function submit(e) {
    e.preventDefault()
    const clean = slugify(slug)
    if (!name.trim()) return setError('Enter the company name.')
    if (!clean) return setError('Enter a web address using letters or numbers.')
    setSaving(true)
    try {
      await createClient(siteId, clean, { name: name.trim(), logo: '', sector: '', about: '', published: true })
      onCreated(clean)
    } catch (err) {
      setError(err.message === 'exists'
        ? 'A client with this web address already exists. Change the address below.'
        : 'Could not create the client. Check your connection and try again.')
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] z-50 flex items-center justify-center p-4 animate-fade-in">
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-label="Add client"
        className="bg-white rounded-xl shadow-modal w-full max-w-md animate-scale-in"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="text-[15px] font-semibold text-slate-900">Add client</h2>
          <button type="button" onClick={onClose} aria-label="Close"
            className="p-1.5 -mr-1.5 rounded-md hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 py-5 flex flex-col gap-4">
          <Input
            label="Company name"
            value={name}
            onChange={e => changeName(e.target.value)}
            placeholder="e.g. Lasaco Assurance Plc"
            autoFocus
          />
          <div className="flex flex-col gap-1.5">
            <Input
              label="Web address"
              hint="can’t be changed later"
              value={slug}
              onChange={e => { setSlug(e.target.value.toLowerCase()); setEdited(true); setError('') }}
              placeholder="lasaco-assurance-plc"
            />
            <p className="text-xs text-slate-400 break-all">
              {site?.domain}/client.html?c=<span className="text-slate-600">{slugify(slug) || '…'}</span>
            </p>
          </div>
          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
        </div>

        <div className="px-6 py-4 flex justify-end gap-2 border-t border-slate-100">
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" loading={saving}><Check className="h-4 w-4" /> Create client</Button>
        </div>
      </form>
    </div>
  )
}

// ─── One row ──────────────────────────────────────────────────────────────────

function ClientRow({ client, siteId, site, fileCount, onToggle, onDelete }) {
  const [toggling, setToggling] = useState(false)
  const live = client.published !== false

  async function toggle(next) {
    setToggling(true)
    try { await onToggle(client, next) } finally { setToggling(false) }
  }

  return (
    <li className="flex items-center gap-3 sm:gap-4 px-4 sm:px-5 py-3 hover:bg-slate-50/60 transition-colors">
      <Link to={client.id} className="flex items-center gap-3.5 min-w-0 flex-1 group">
        <ClientLogo client={client} className="h-11 w-11" />
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-900 truncate group-hover:text-brand-700 transition-colors">{client.name}</p>
          <p className="text-xs text-slate-400 truncate">
            {client.sector ? `${client.sector} · ` : ''}{fileCount} file{fileCount === 1 ? '' : 's'}
          </p>
        </div>
      </Link>

      <div className="hidden sm:block w-24">
        <Badge variant={live ? 'live' : 'draft'}>{live ? 'Live' : 'Hidden'}</Badge>
      </div>

      <Switch checked={live} onChange={toggle} disabled={toggling} label={live ? 'Hide from website' : 'Show on website'} />

      <div className="flex items-center">
        <a href={`https://${site?.domain}/client.html?c=${client.id}`} target="_blank" rel="noreferrer"
          aria-label="View on website" title="View on website"
          className="hidden sm:inline-flex p-1.5 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors">
          <ExternalLink className="h-4 w-4" />
        </a>
        <Link to={client.id} aria-label="Edit" title="Edit"
          className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors">
          <Pencil className="h-4 w-4" />
        </Link>
        <button onClick={() => onDelete(client)} aria-label="Delete" title="Delete"
          className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors">
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </li>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Clients() {
  const { siteId }                      = useParams()
  const site                            = getSite(siteId)
  const navigate                        = useNavigate()
  const toast                           = useToast()
  const [clients, setClients]           = useState([])
  const [counts, setCounts]             = useState({})
  const [loading, setLoading]           = useState(true)
  const [loadError, setLoadError]       = useState(false)
  const [query, setQuery]               = useState('')
  const [adding, setAdding]             = useState(false)
  const [importing, setImporting]       = useState(false)
  const [confirmModal, setConfirmModal] = useState(null)

  async function load() {
    setLoading(true)
    setLoadError(false)
    try {
      const [list, files] = await Promise.all([getClients(siteId), getAllClientDocs(siteId)])
      const c = {}
      files.forEach(f => { c[f.clientId] = (c[f.clientId] || 0) + 1 })
      setClients(list)
      setCounts(c)
    } catch (e) {
      console.error(e)
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [siteId])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? clients.filter(c => String(c.name || '').toLowerCase().includes(q)) : clients
  }, [clients, query])

  const liveCount = clients.filter(c => c.published !== false).length

  async function handleToggle(client, next) {
    setClients(list => list.map(c => c.id === client.id ? { ...c, published: next } : c))
    try {
      await updateClient(siteId, client.id, { published: next })
      toast(next ? `${client.name} is now on the website` : `${client.name} is hidden from the website`)
    } catch (e) {
      console.error(e)
      setClients(list => list.map(c => c.id === client.id ? { ...c, published: !next } : c))
      toast('Could not change that client. Please try again.', 'error')
    }
  }

  function handleDelete(client) {
    const n = counts[client.id] || 0
    setConfirmModal({
      title: 'Delete client',
      message: `“${client.name}” will be removed from the website${n ? `, along with its ${n} file${n === 1 ? '' : 's'}` : ''}. To hide it for now instead, switch it off.`,
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: async () => {
        try {
          await deleteClient(siteId, client.id)
          setClients(list => list.filter(c => c.id !== client.id))
          toast('Client deleted')
        } catch (e) {
          console.error(e)
          toast('Could not delete the client.', 'error')
        } finally {
          setConfirmModal(null)
        }
      },
    })
  }

  function handleImport() {
    setConfirmModal({
      title: 'Import existing clients',
      message: `This adds the ${CLIENT_SEEDS.length} companies currently listed on the website, so you can start attaching files to them. You can edit or remove any of them afterwards.`,
      confirmLabel: 'Import',
      onConfirm: async () => {
        setImporting(true)
        try {
          const added = await importClients(siteId, CLIENT_SEEDS)
          toast(`${added} client${added === 1 ? '' : 's'} imported`)
          await load()
        } catch (e) {
          console.error(e)
          toast('Could not import the clients. Please try again.', 'error')
        } finally {
          setImporting(false)
          setConfirmModal(null)
        }
      },
    })
  }

  return (
    <div>
      <PageHeader
        eyebrow={site?.name}
        title="Clients"
        subtitle={loading ? ' ' : `${clients.length} client${clients.length === 1 ? '' : 's'} · ${liveCount} on the website`}
        actions={
          <Button onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4" /> Add client
          </Button>
        }
      />

      <div className="px-5 sm:px-8 py-6 max-w-4xl">
        <p className="mb-5 text-[13px] text-slate-500 flex items-start gap-2 max-w-2xl">
          <Info className="h-4 w-4 mt-px flex-shrink-0 text-slate-400" />
          <span>
            Each client gets its own page on <span className="font-medium text-slate-700">{site?.domain}</span> where
            visitors can view and download the reports and notices you add here. Changes show on the website straight away.
          </span>
        </p>

        {loading ? (
          <div className="flex flex-col gap-2">
            {[1, 2, 3, 4, 5].map(i => <div key={i} className="h-[68px] rounded-xl bg-slate-100 animate-pulse" />)}
          </div>
        ) : loadError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700 flex items-center justify-between gap-4">
            <span>Couldn’t load clients. Check your connection and permissions.</span>
            <Button variant="secondary" size="sm" onClick={load}>Retry</Button>
          </div>
        ) : clients.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white py-16 px-6 flex flex-col items-center text-center">
            <div className="w-11 h-11 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-4">
              <Briefcase className="h-5 w-5" />
            </div>
            <p className="font-medium text-slate-900">No clients yet</p>
            <p className="text-sm text-slate-500 mt-1 max-w-md">
              The website now shows the clients you add here. Import the {CLIENT_SEEDS.length} companies it lists today,
              or add them one at a time.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Button onClick={handleImport} loading={importing}>
                <Download className="h-4 w-4" /> Import existing clients
              </Button>
              <Button variant="secondary" onClick={() => setAdding(true)}>
                <Plus className="h-4 w-4" /> Add one
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="relative mb-4 max-w-sm">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search clients"
                aria-label="Search clients"
                className="w-full h-9 rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none transition-colors hover:border-slate-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 placeholder:text-slate-400"
              />
            </div>

            {shown.length === 0 ? (
              <p className="text-sm text-slate-500 py-10 text-center">No clients match “{query}”.</p>
            ) : (
              <Card className="overflow-hidden">
                <ul className="divide-y divide-slate-100">
                  {shown.map(c => (
                    <ClientRow
                      key={c.id}
                      client={c}
                      siteId={siteId}
                      site={site}
                      fileCount={counts[c.id] || 0}
                      onToggle={handleToggle}
                      onDelete={handleDelete}
                    />
                  ))}
                </ul>
              </Card>
            )}
          </>
        )}
      </div>

      {adding && (
        <AddClientModal
          siteId={siteId}
          onClose={() => setAdding(false)}
          onCreated={id => navigate(id)}
        />
      )}

      {confirmModal && (
        <ConfirmModal
          title={confirmModal.title}
          message={confirmModal.message}
          confirmLabel={confirmModal.confirmLabel}
          danger={confirmModal.danger}
          onConfirm={confirmModal.onConfirm}
          onCancel={() => setConfirmModal(null)}
        />
      )}
    </div>
  )
}
