import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  getClient, updateClient, getClientDocs, addClientDocs, updateClientDoc, deleteClientDoc,
} from '@/lib/firestore'
import { uploadToCloudinary, uploadFileToCloudinary } from '@/lib/cloudinary'
import {
  ACCEPTED_FILES, MAX_FILE_MB, SECTOR_SUGGESTIONS, DOC_CATEGORIES,
  yearOptions, fileExt, formatBytes, titleFromFileName, isHttpUrl, groupDocs,
} from '@/lib/clientDocs'
import { getSite } from '@/lib/sites'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { Input, Textarea, Select } from '@/components/ui/Input'
import { Switch } from '@/components/ui/Switch'
import { Card, CardHeader, CardBody } from '@/components/ui/Card'
import { useToast } from '@/components/ui/Toast'
import { ConfirmModal } from '@/components/ui/ConfirmModal'
import { ClientLogo, CategoryField, Spinner } from './clientParts'
import { clsx } from 'clsx'
import {
  ArrowLeft, ExternalLink, Upload, Trash2, Save, Pencil, Check, X, FileUp, Link2, FolderOpen,
} from 'lucide-react'

const ACCEPTED_RE = /\.(pdf|docx?|xlsx?|pptx?|csv)$/i

// ─── Details: name, logo, sector, about ───────────────────────────────────────

function DetailsCard({ siteId, clientId, form, setForm, dirty, saving, onSave }) {
  const toast = useToast()
  const fileRef = useRef()
  const [uploading, setUploading] = useState(false)

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }))

  async function uploadLogo(file) {
    if (!file) return
    if (!file.type.startsWith('image/')) return toast('Please choose an image file (PNG, JPG or WebP).', 'error')
    setUploading(true)
    try {
      const res = await uploadToCloudinary(file, `apel-admin/${siteId}/clients/${clientId}`)
      set('logo', res.secure_url)
    } catch {
      toast('Logo upload failed. Please try again.', 'error')
    } finally {
      setUploading(false)
    }
  }

  return (
    <Card>
      <CardHeader><h2 className="text-sm font-semibold text-slate-900">Company details</h2></CardHeader>
      <CardBody className="flex flex-col sm:flex-row gap-6">
        {/* Logo */}
        <div className="sm:w-44 flex-shrink-0 flex flex-col gap-2">
          <span className="field-label">Logo</span>
          <div className="h-28 rounded-lg border border-slate-200 bg-white flex items-center justify-center p-3 relative">
            {uploading
              ? <Spinner className="h-5 w-5 text-brand-600" />
              : <ClientLogo client={{ name: form.name, logo: form.logo }} className="h-full w-full border-0" rounded="rounded-md" key={form.logo} />}
          </div>
          <div className="flex gap-2">
            <Button size="xs" variant="secondary" onClick={() => fileRef.current?.click()} disabled={uploading}>
              <Upload className="h-3 w-3" /> {form.logo ? 'Replace' : 'Upload'}
            </Button>
            {form.logo && (
              <Button size="xs" variant="ghost" onClick={() => set('logo', '')} disabled={uploading}>Remove</Button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden"
            onChange={e => { uploadLogo(e.target.files[0]); e.target.value = '' }} />
        </div>

        {/* Fields */}
        <div className="flex-1 flex flex-col gap-4 min-w-0">
          <Input label="Company name" value={form.name} onChange={e => set('name', e.target.value)} />
          <div>
            <Input
              label="Sector"
              hint="optional — visitors can filter the clients page by it"
              list="client-sectors"
              value={form.sector}
              onChange={e => set('sector', e.target.value)}
              placeholder="e.g. Insurance"
            />
            <datalist id="client-sectors">
              {SECTOR_SUGGESTIONS.map(s => <option key={s} value={s} />)}
            </datalist>
          </div>
          <Textarea
            label="About"
            hint="optional — a sentence or two shown beside the documents"
            rows={3}
            value={form.about}
            onChange={e => set('about', e.target.value)}
          />
          <div className="flex items-center justify-end gap-3">
            {dirty && <span className="text-xs text-amber-600">Unsaved changes</span>}
            <Button onClick={onSave} loading={saving} disabled={!dirty || !form.name.trim() || uploading}>
              <Save className="h-4 w-4" /> Save details
            </Button>
          </div>
        </div>
      </CardBody>
    </Card>
  )
}

// ─── Add files ────────────────────────────────────────────────────────────────

function AddFiles({ siteId, clientId, extraCategories, onAdded }) {
  const toast = useToast()
  const fileRef = useRef()
  const years = useMemo(yearOptions, [])
  const [mode, setMode]         = useState('upload')            // 'upload' | 'link'
  const [category, setCategory] = useState(DOC_CATEGORIES[0])
  const [year, setYear]         = useState(new Date().getFullYear())
  const [busy, setBusy]         = useState('')
  const [dragging, setDragging] = useState(false)
  const [linkTitle, setLinkTitle] = useState('')
  const [linkUrl, setLinkUrl]     = useState('')

  async function save(items) {
    try {
      onAdded(await addClientDocs(siteId, clientId, items))
      toast(`${items.length} file${items.length === 1 ? '' : 's'} added to ${category.trim()} ${year}`)
      return true
    } catch (e) {
      console.error(e)
      toast('The file uploaded but could not be saved. Please try again.', 'error')
      return false
    }
  }

  async function handleFiles(fileList) {
    const files = Array.from(fileList || [])
    if (!files.length) return
    if (!category.trim()) return toast('Choose or type a category first.', 'error')

    const items = []
    const problems = []
    for (let i = 0; i < files.length; i++) {
      const f = files[i]
      if (!ACCEPTED_RE.test(f.name)) { problems.push(`${f.name}: only PDF, Word, Excel, PowerPoint and CSV files are supported.`); continue }
      if (f.size > MAX_FILE_MB * 1024 * 1024) { problems.push(`${f.name}: larger than ${MAX_FILE_MB} MB.`); continue }
      setBusy(files.length > 1 ? `Uploading ${i + 1} of ${files.length}…` : 'Uploading…')
      try {
        const res = await uploadFileToCloudinary(f, `apel-admin/${siteId}/clients/${clientId}`)
        items.push({
          category: category.trim(),
          year: Number(year),
          title: titleFromFileName(f.name),
          fileUrl: res.secure_url,
          fileName: f.name,
          size: res.bytes || f.size,
        })
      } catch (e) {
        console.error(e)
        problems.push(`${f.name}: ${e.message}`)
      }
    }
    setBusy(items.length ? 'Saving…' : '')
    if (items.length) await save(items)
    setBusy('')
    problems.slice(0, 3).forEach(p => toast(p, 'error'))
    if (problems.length > 3) toast(`…and ${problems.length - 3} more file${problems.length - 3 === 1 ? '' : 's'} failed.`, 'error')
  }

  async function addLink(e) {
    e.preventDefault()
    if (!category.trim()) return toast('Choose or type a category first.', 'error')
    if (!isHttpUrl(linkUrl)) return toast('Enter a full link that starts with https://', 'error')
    setBusy('Saving…')
    const url = linkUrl.trim()
    let host = ''
    try { host = new URL(url).hostname.replace(/^www\./, '') } catch { /* validated above */ }
    const ok = await save([{
      category: category.trim(), year: Number(year), title: linkTitle.trim() || host || 'Document',
      fileUrl: url, fileName: '', size: 0,
    }])
    setBusy('')
    if (ok) { setLinkTitle(''); setLinkUrl('') }
  }

  const disabled = !!busy

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-slate-900">Add documents</h2>
          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium" role="tablist">
            {[['upload', 'Upload files', FileUp], ['link', 'Paste a link', Link2]].map(([key, label, Icon]) => (
              <button
                key={key}
                role="tab"
                aria-selected={mode === key}
                onClick={() => setMode(key)}
                disabled={disabled}
                className={clsx(
                  'inline-flex items-center gap-1.5 px-2.5 h-7 rounded-md transition-colors',
                  mode === key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                )}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardBody className="flex flex-col gap-5">
        <div className="grid sm:grid-cols-2 gap-4 items-start">
          <CategoryField value={category} onChange={setCategory} extra={extraCategories} />
          <Select label="Year" value={year} onChange={e => setYear(Number(e.target.value))}>
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </Select>
        </div>

        {mode === 'upload' ? (
          <label
            onDragOver={e => { e.preventDefault(); if (!disabled) setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={e => { e.preventDefault(); setDragging(false); if (!disabled) handleFiles(e.dataTransfer.files) }}
            className={clsx(
              'flex flex-col items-center gap-2.5 rounded-lg border border-dashed p-8 text-center transition-colors',
              disabled ? 'cursor-wait' : 'cursor-pointer',
              dragging || busy ? 'border-brand-500 bg-brand-50/60' : 'border-slate-300 hover:border-slate-400 hover:bg-slate-50'
            )}
          >
            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
              {busy ? <Spinner className="h-5 w-5 text-brand-600" /> : <FileUp className="h-5 w-5" />}
            </div>
            <div>
              <p className="text-sm font-medium text-slate-700">{busy || 'Drop files here or click to browse'}</p>
              <p className="text-xs text-slate-400 mt-0.5">
                PDF, Word, Excel, PowerPoint or CSV · up to {MAX_FILE_MB} MB each · you can pick several at once
              </p>
            </div>
            <input
              ref={fileRef}
              type="file"
              multiple
              accept={ACCEPTED_FILES}
              className="hidden"
              disabled={disabled}
              onChange={e => { handleFiles(e.target.files); e.target.value = '' }}
            />
          </label>
        ) : (
          <form onSubmit={addLink} className="flex flex-col gap-4">
            <Input label="Link" hint="a shared file, e.g. from Google Drive" value={linkUrl}
              onChange={e => setLinkUrl(e.target.value)} placeholder="https://drive.google.com/file/d/…" />
            <Input label="Title" hint="what visitors will see" value={linkTitle}
              onChange={e => setLinkTitle(e.target.value)} placeholder="e.g. Annual Report 2024" />
            <div className="flex justify-end">
              <Button type="submit" loading={disabled} disabled={!linkUrl.trim()}>
                <Check className="h-4 w-4" /> Add link
              </Button>
            </div>
            <p className="text-xs text-slate-400 -mt-1">Linked files open in a new tab; they can be viewed but not downloaded from the site.</p>
          </form>
        )}
      </CardBody>
    </Card>
  )
}

// ─── One file ─────────────────────────────────────────────────────────────────

function DocRow({ doc, extraCategories, onSave, onDelete }) {
  const years = useMemo(() => {
    const list = yearOptions()
    return doc.year && !list.includes(doc.year) ? [...list, doc.year].sort((a, b) => b - a) : list
  }, [doc.year])
  const [editing, setEditing] = useState(false)
  const [saving, setSaving]   = useState(false)
  const [form, setForm]       = useState({ title: doc.title || '', category: doc.category || '', year: doc.year || new Date().getFullYear() })

  function startEdit() {
    setForm({ title: doc.title || '', category: doc.category || '', year: doc.year || new Date().getFullYear() })
    setEditing(true)
  }

  async function save() {
    if (!form.category.trim()) return
    setSaving(true)
    try {
      await onSave(doc, { title: form.title.trim() || doc.fileName || 'Document', category: form.category.trim(), year: Number(form.year) })
      setEditing(false)
    } finally {
      setSaving(false)
    }
  }

  const ext = fileExt(doc.fileName) || 'LINK'

  if (editing) {
    return (
      <li className="px-5 py-4 bg-slate-50/70 flex flex-col gap-4">
        <Input label="Title" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
        <div className="grid sm:grid-cols-2 gap-4 items-start">
          <CategoryField value={form.category} onChange={v => setForm(f => ({ ...f, category: v }))} extra={[...extraCategories, doc.category]} />
          <Select label="Year" value={form.year} onChange={e => setForm(f => ({ ...f, year: Number(e.target.value) }))}>
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </Select>
        </div>
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="secondary" onClick={() => setEditing(false)} disabled={saving}><X className="h-3.5 w-3.5" /> Cancel</Button>
          <Button size="sm" onClick={save} loading={saving} disabled={!form.category.trim()}><Check className="h-3.5 w-3.5" /> Save</Button>
        </div>
      </li>
    )
  }

  return (
    <li className="flex items-center gap-3.5 px-5 py-3">
      <div className="h-10 w-10 flex-shrink-0 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center text-[10px] font-bold tracking-wide">
        {ext.slice(0, 4)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-slate-900 truncate">{doc.title || doc.fileName || 'Document'}</p>
        <p className="text-xs text-slate-400 truncate">
          {[doc.year, ext, formatBytes(doc.size)].filter(Boolean).join(' · ')}
        </p>
      </div>
      <div className="flex items-center">
        <a href={doc.fileUrl} target="_blank" rel="noreferrer" aria-label="Open file" title="Open file"
          className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors">
          <ExternalLink className="h-4 w-4" />
        </a>
        <button onClick={startEdit} aria-label="Edit" title="Edit"
          className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors">
          <Pencil className="h-4 w-4" />
        </button>
        <button onClick={() => onDelete(doc)} aria-label="Remove" title="Remove"
          className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors">
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </li>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ClientEditor() {
  const { siteId, clientId }            = useParams()
  const site                            = getSite(siteId)
  const toast                           = useToast()
  const [status, setStatus]             = useState('loading')   // loading | ready | missing | error
  const [saved, setSaved]               = useState(null)        // what is stored
  const [form, setForm]                 = useState(null)        // what is on screen
  const [docs, setDocs]                 = useState([])
  const [saving, setSaving]             = useState(false)
  const [confirmModal, setConfirmModal] = useState(null)

  async function load() {
    setStatus('loading')
    try {
      const [client, files] = await Promise.all([getClient(siteId, clientId), getClientDocs(siteId, clientId)])
      if (!client) return setStatus('missing')
      const f = { name: client.name || '', logo: client.logo || '', sector: client.sector || '', about: client.about || '' }
      setSaved({ ...f, published: client.published !== false })
      setForm(f)
      setDocs(files)
      setStatus('ready')
    } catch (e) {
      console.error(e)
      setStatus('error')
    }
  }

  useEffect(() => { load() }, [siteId, clientId])

  const dirty = !!form && !!saved && ['name', 'logo', 'sector', 'about'].some(k => form[k] !== saved[k])

  // Don't lose typing or a just-uploaded logo by accident.
  useEffect(() => {
    if (!dirty) return
    const warn = e => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  async function saveDetails() {
    setSaving(true)
    try {
      const data = { name: form.name.trim(), logo: form.logo.trim(), sector: form.sector.trim(), about: form.about.trim() }
      await updateClient(siteId, clientId, data)
      setSaved(s => ({ ...s, ...data }))
      setForm(f => ({ ...f, ...data }))
      toast('Details saved')
    } catch (e) {
      console.error(e)
      toast('Could not save. Check your connection and try again.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function setPublished(next) {
    const prev = saved.published
    setSaved(s => ({ ...s, published: next }))
    try {
      await updateClient(siteId, clientId, { published: next })
      toast(next ? 'Now on the website' : 'Hidden from the website')
    } catch (e) {
      console.error(e)
      setSaved(s => ({ ...s, published: prev }))
      toast('Could not change that. Please try again.', 'error')
    }
  }

  async function saveDoc(doc, data) {
    try {
      await updateClientDoc(siteId, doc.id, data)
      setDocs(list => list.map(d => d.id === doc.id ? { ...d, ...data } : d))
      toast('File updated')
    } catch (e) {
      console.error(e)
      toast('Could not update the file.', 'error')
      throw e
    }
  }

  function removeDoc(doc) {
    setConfirmModal({
      title: 'Remove file',
      message: `“${doc.title || doc.fileName || 'This file'}” will be taken off the website. The file itself stays in your Cloudinary library.`,
      confirmLabel: 'Remove',
      danger: true,
      onConfirm: async () => {
        try {
          await deleteClientDoc(siteId, doc.id)
          setDocs(list => list.filter(d => d.id !== doc.id))
          toast('File removed')
        } catch (e) {
          console.error(e)
          toast('Could not remove the file.', 'error')
        } finally {
          setConfirmModal(null)
        }
      },
    })
  }

  const groups = useMemo(() => groupDocs(docs), [docs])
  const extraCategories = useMemo(() => [...new Set(docs.map(d => d.category).filter(Boolean))], [docs])

  if (status === 'loading') {
    return (
      <div>
        <PageHeader eyebrow={site?.name} title="Client" subtitle=" " />
        <div className="px-5 sm:px-8 py-6 max-w-4xl flex flex-col gap-4">
          {[1, 2].map(i => <div key={i} className="h-56 rounded-xl bg-slate-100 animate-pulse" />)}
        </div>
      </div>
    )
  }

  if (status === 'missing' || status === 'error') {
    return (
      <div>
        <PageHeader eyebrow={site?.name} title="Client" />
        <div className="px-5 sm:px-8 py-6 max-w-4xl">
          <div className={clsx(
            'rounded-xl border px-5 py-4 text-sm flex items-center justify-between gap-4',
            status === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-slate-200 bg-white text-slate-600'
          )}>
            <span>{status === 'error' ? 'Couldn’t load this client. Check your connection and permissions.' : 'This client doesn’t exist (it may have been deleted).'}</span>
            {status === 'error'
              ? <Button variant="secondary" size="sm" onClick={load}>Retry</Button>
              : <Link to=".." relative="path" className="text-brand-700 font-medium hover:underline whitespace-nowrap">Back to clients</Link>}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        eyebrow={
          <Link to=".." relative="path" className="inline-flex items-center gap-1 hover:text-slate-700 transition-colors">
            <ArrowLeft className="h-3 w-3" /> Clients
          </Link>
        }
        title={saved.name || 'Client'}
        subtitle={`${docs.length} file${docs.length === 1 ? '' : 's'} · ${saved.published ? 'on the website' : 'hidden from the website'}`}
        actions={
          <>
            <div className="hidden sm:flex items-center gap-2 mr-2">
              <Switch checked={saved.published} onChange={setPublished} label={saved.published ? 'Hide from website' : 'Show on website'} />
              <span className={clsx('text-sm', saved.published ? 'text-slate-900 font-medium' : 'text-slate-500')}>
                {saved.published ? 'Live' : 'Hidden'}
              </span>
            </div>
            <a
              href={`https://${site?.domain}/client.html?c=${clientId}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 h-9 px-3.5 text-sm font-medium rounded-lg bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:border-slate-300 transition-colors"
            >
              <ExternalLink className="h-4 w-4" /> View page
            </a>
          </>
        }
      />

      <div className="px-5 sm:px-8 py-6 max-w-4xl flex flex-col gap-6">
        <DetailsCard
          siteId={siteId}
          clientId={clientId}
          form={form}
          setForm={setForm}
          dirty={dirty}
          saving={saving}
          onSave={saveDetails}
        />

        <AddFiles
          siteId={siteId}
          clientId={clientId}
          extraCategories={extraCategories}
          onAdded={added => setDocs(list => [...list, ...added])}
        />

        <section aria-labelledby="files-heading" className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between">
            <h2 id="files-heading" className="text-sm font-semibold text-slate-900">Published documents</h2>
            <span className="text-xs text-slate-400">{docs.length} in total</span>
          </div>

          {docs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white py-12 px-6 flex flex-col items-center text-center">
              <div className="w-11 h-11 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                <FolderOpen className="h-5 w-5" />
              </div>
              <p className="font-medium text-slate-900">No documents yet</p>
              <p className="text-sm text-slate-500 mt-1 max-w-sm">
                Pick a category and year above, then drop in the report. It appears on the client’s page straight away.
              </p>
            </div>
          ) : (
            groups.map(g => (
              <Card key={g.name} className="overflow-hidden">
                <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                  <h3 className="text-[13px] font-semibold text-slate-800">{g.name}</h3>
                  <span className="text-xs text-slate-400">{g.docs.length} file{g.docs.length === 1 ? '' : 's'}</span>
                </div>
                <ul className="divide-y divide-slate-100">
                  {g.docs.map(d => (
                    <DocRow key={d.id} doc={d} extraCategories={extraCategories} onSave={saveDoc} onDelete={removeDoc} />
                  ))}
                </ul>
              </Card>
            ))
          )}
        </section>
      </div>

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
