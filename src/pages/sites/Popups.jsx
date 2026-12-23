import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getPopups, addPopup, updatePopup, deletePopup, setActivePopup } from '@/lib/firestore'
import { uploadToCloudinary } from '@/lib/cloudinary'
import { getSite } from '@/lib/sites'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Switch } from '@/components/ui/Switch'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { ConfirmModal } from '@/components/ui/ConfirmModal'
import { clsx } from 'clsx'
import { Plus, Pencil, Trash2, X, Check, ExternalLink, Upload, ImageIcon, Eye, Megaphone, Info } from 'lucide-react'

const clampDelay = n => (Number.isFinite(n) ? Math.min(30, Math.max(0, n)) : 1)

function Spinner({ className = 'h-5 w-5' }) {
  return (
    <svg className={clsx('animate-spin', className)} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
    </svg>
  )
}

// ─── Add / Edit modal ─────────────────────────────────────────────────────────

function PopupModal({ popup, siteId, onClose, onSaved }) {
  const toast = useToast()
  const [form, setForm] = useState({
    title:    popup?.title    ?? '',
    imageUrl: popup?.imageUrl ?? '',
    linkUrl:  popup?.linkUrl  ?? '',
    delay:    popup?.delay    ?? 1,
    active:   popup?.active   ?? false,
  })
  const [saving, setSaving]       = useState(false)
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging]   = useState(false)
  const fileRef                   = useRef()

  function set(key, val) { setForm(f => ({ ...f, [key]: val })) }

  async function handleFile(file) {
    if (!file || !file.type.startsWith('image/')) return
    setUploading(true)
    try {
      const res = await uploadToCloudinary(file, `apel-admin/${siteId}/popups`)
      set('imageUrl', res.secure_url)
    } catch {
      toast('Image upload failed. Please try again.', 'error')
    } finally {
      setUploading(false)
    }
  }

  function onDrop(e) {
    e.preventDefault()
    setDragging(false)
    handleFile(e.dataTransfer.files[0])
  }

  async function save() {
    if (!form.imageUrl.trim()) return
    setSaving(true)
    try {
      await onSaved(form)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] z-50 flex items-center justify-center p-4 animate-fade-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={popup ? 'Edit popup' : 'New popup'}
        className="bg-white rounded-xl shadow-modal w-full max-w-lg max-h-[92vh] flex flex-col animate-scale-in"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 flex-shrink-0">
          <h2 className="text-[15px] font-semibold text-slate-900">{popup ? 'Edit popup' : 'New popup'}</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 -mr-1.5 rounded-md hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 py-5 flex flex-col gap-5 overflow-y-auto">
          <Input
            label="Name"
            hint="only you see this"
            value={form.title}
            onChange={e => set('title', e.target.value)}
            placeholder="e.g. Balanced Fund promo"
          />

          {/* Image */}
          <div className="flex flex-col gap-1.5">
            <span className="field-label">Image <span className="text-red-500">*</span></span>

            {form.imageUrl && !uploading ? (
              <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-slate-50 group">
                <img src={form.imageUrl} alt="Popup preview" className="w-full max-h-56 object-contain" />
                <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/40 transition-colors flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="opacity-0 group-hover:opacity-100 focus:opacity-100 flex items-center gap-1.5 bg-white text-slate-800 text-xs font-medium px-3 py-1.5 rounded-md shadow-sm transition-opacity"
                  >
                    <Upload className="h-3.5 w-3.5" /> Replace image
                  </button>
                </div>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => handleFile(e.target.files[0])} />
              </div>
            ) : (
              <label
                onDragOver={e => { e.preventDefault(); setDragging(true) }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                className={clsx(
                  'flex flex-col items-center gap-2.5 rounded-lg border border-dashed p-7 cursor-pointer transition-colors text-center',
                  dragging || uploading
                    ? 'border-brand-500 bg-brand-50/60'
                    : 'border-slate-300 hover:border-slate-400 hover:bg-slate-50'
                )}
              >
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                  {uploading ? <Spinner className="h-5 w-5 text-brand-600" /> : <ImageIcon className="h-5 w-5" />}
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-700">
                    {uploading ? 'Uploading…' : 'Drop an image or click to browse'}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">PNG, JPG or WebP · shown at its natural size</p>
                </div>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => handleFile(e.target.files[0])} />
              </label>
            )}

            <input
              value={form.imageUrl}
              onChange={e => set('imageUrl', e.target.value)}
              placeholder="…or paste an image URL"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600 outline-none transition-colors hover:border-slate-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 placeholder:text-slate-400"
            />
          </div>

          <Input
            label="Link"
            hint="where it goes when clicked — optional"
            value={form.linkUrl}
            onChange={e => set('linkUrl', e.target.value)}
            placeholder="https://mutualfund.apel.com.ng"
          />

          <div className="grid grid-cols-2 gap-4 items-start">
            <Input
              label="Appears after"
              hint="seconds"
              type="number"
              min="0"
              max="30"
              value={form.delay}
              onChange={e => set('delay', e.target.value === '' ? '' : Number(e.target.value))}
            />
            <div className="flex flex-col gap-1.5">
              <span className="field-label">Status</span>
              <div className="h-[38px] flex items-center gap-2.5">
                <Switch checked={form.active} onChange={v => set('active', v)} label="Live on site" />
                <span className={clsx('text-sm', form.active ? 'text-slate-900 font-medium' : 'text-slate-500')}>
                  {form.active ? 'Live on site' : 'Off'}
                </span>
              </div>
            </div>
          </div>

          {form.active && (
            <p className="-mt-2 text-xs text-slate-500 flex items-start gap-1.5">
              <Info className="h-3.5 w-3.5 mt-px flex-shrink-0 text-slate-400" />
              Only one popup can be live at a time — saving will switch any other live popup off.
            </p>
          )}
        </div>

        <div className="px-6 py-4 flex justify-end gap-2 border-t border-slate-100 flex-shrink-0">
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={save} loading={saving} disabled={!form.imageUrl.trim() || uploading}>
            <Check className="h-4 w-4" /> {popup ? 'Save changes' : 'Create popup'}
          </Button>
        </div>
      </div>
    </div>
  )
}

// ─── Preview (how visitors will see it) ───────────────────────────────────────

function PreviewModal({ popup, onClose }) {
  return (
    <div className="fixed inset-0 bg-slate-900/75 z-50 flex items-center justify-center p-6 animate-fade-in">
      <button
        onClick={onClose}
        aria-label="Close preview"
        className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/95 text-slate-800 flex items-center justify-center shadow-md hover:bg-white transition-colors"
      >
        <X className="h-4 w-4" />
      </button>
      <div className="flex flex-col items-center gap-3 animate-scale-in">
        <img src={popup.imageUrl} alt={popup.title || 'Popup preview'} className="max-w-[92vw] max-h-[80vh] object-contain rounded-xl shadow-modal bg-white" />
        <p className="text-xs text-white/70">Preview — this is how visitors will see it</p>
      </div>
    </div>
  )
}

// ─── Popup card ───────────────────────────────────────────────────────────────

function PopupCard({ popup, onEdit, onDelete, onPreview, onToggleActive }) {
  const [toggling, setToggling] = useState(false)

  async function toggle(next) {
    setToggling(true)
    try { await onToggleActive(popup.id, next) } finally { setToggling(false) }
  }

  return (
    <div className={clsx(
      'bg-white rounded-xl border overflow-hidden shadow-card transition-shadow hover:shadow-hover flex flex-col',
      popup.active ? 'border-brand-300 ring-1 ring-brand-500/20' : 'border-slate-200/80'
    )}>
      <button
        type="button"
        onClick={() => onPreview(popup)}
        className="relative aspect-[4/3] bg-slate-100 overflow-hidden block w-full cursor-zoom-in"
        aria-label="Preview popup"
      >
        {popup.imageUrl
          ? <img src={popup.imageUrl} alt={popup.title} className="w-full h-full object-contain p-2" />
          : <div className="w-full h-full flex items-center justify-center text-slate-300 text-xs">No image</div>}
        {popup.active && (
          <span className="absolute top-2.5 left-2.5"><Badge variant="live" className="bg-white shadow-sm">Live</Badge></span>
        )}
      </button>

      <div className="px-4 pt-3.5 pb-3 flex-1">
        <p className="font-medium text-slate-900 text-sm truncate">{popup.title || 'Untitled popup'}</p>
        {popup.linkUrl ? (
          <a
            href={popup.linkUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 text-xs text-slate-500 hover:text-brand-700 mt-1 truncate transition-colors"
          >
            <ExternalLink className="h-3 w-3 flex-shrink-0" />
            <span className="truncate">{popup.linkUrl.replace(/^https?:\/\//, '')}</span>
          </a>
        ) : (
          <p className="text-xs text-slate-400 mt-1">No link</p>
        )}
        <p className="text-xs text-slate-400 mt-0.5">Appears after {popup.delay ?? 1}s</p>
      </div>

      <div className="px-4 py-2.5 border-t border-slate-100 flex items-center gap-2.5">
        <Switch checked={!!popup.active} onChange={toggle} disabled={toggling} label={popup.active ? 'Turn off' : 'Make live'} />
        <span className="text-xs text-slate-500">{popup.active ? 'Live' : 'Off'}</span>
        <div className="ml-auto flex items-center">
          <button onClick={() => onPreview(popup)} aria-label="Preview" title="Preview"
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors">
            <Eye className="h-4 w-4" />
          </button>
          <button onClick={() => onEdit(popup)} aria-label="Edit" title="Edit"
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors">
            <Pencil className="h-4 w-4" />
          </button>
          <button onClick={() => onDelete(popup)} aria-label="Delete" title="Delete"
            className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function Popups() {
  const { siteId }                      = useParams()
  const site                            = getSite(siteId)
  const [popups, setPopups]             = useState([])
  const [loading, setLoading]           = useState(true)
  const [loadError, setLoadError]       = useState(false)
  const [modal, setModal]               = useState(null)   // null | 'new' | popup object
  const [preview, setPreview]           = useState(null)
  const [confirmModal, setConfirmModal] = useState(null)
  const toast                           = useToast()

  async function load() {
    setLoading(true)
    setLoadError(false)
    try {
      setPopups(await getPopups(siteId))
    } catch (e) {
      console.error(e)
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [siteId])

  async function handleSave(form) {
    const payload = { ...form, delay: clampDelay(Number(form.delay)) }
    try {
      let id = modal?.id
      if (id) {
        await updatePopup(siteId, id, payload)
      } else {
        id = (await addPopup(siteId, payload)).id
      }
      // Only one popup may be live: switching this one on switches the rest off.
      if (payload.active) await setActivePopup(siteId, id)
      toast(modal?.id ? 'Popup updated' : 'Popup created')
      await load()
      setModal(null)
    } catch (e) {
      console.error(e)
      toast('Could not save the popup. Check your connection and try again.', 'error')
    }
  }

  async function handleToggleActive(popupId, nextActive) {
    try {
      if (nextActive) {
        await setActivePopup(siteId, popupId)
        toast(`Popup is live on ${site?.domain}`)
      } else {
        await updatePopup(siteId, popupId, { active: false })
        toast('Popup switched off')
      }
      await load()
    } catch (e) {
      console.error(e)
      toast('Could not change the popup. Please try again.', 'error')
    }
  }

  function handleDelete(popup) {
    setConfirmModal({
      title: 'Delete popup',
      message: `"${popup.title || 'This popup'}" will be permanently deleted.${popup.active ? ' It is live right now, so it will disappear from the website.' : ''}`,
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: async () => {
        try {
          await deletePopup(siteId, popup.id)
          setPopups(p => p.filter(x => x.id !== popup.id))
          toast('Popup deleted')
        } catch (e) {
          console.error(e)
          toast('Could not delete the popup.', 'error')
        } finally {
          setConfirmModal(null)
        }
      },
    })
  }

  const live = popups.find(p => p.active)

  return (
    <div>
      <PageHeader
        eyebrow={site?.name}
        title="Popups"
        subtitle={
          loading ? ' ' :
          `${popups.length} popup${popups.length !== 1 ? 's' : ''} · ${live ? `“${live.title || 'Untitled'}” is live` : 'none live'}`
        }
        actions={
          <Button onClick={() => setModal('new')}>
            <Plus className="h-4 w-4" /> New popup
          </Button>
        }
      />

      <div className="px-5 sm:px-8 py-6 max-w-6xl">
        <p className="mb-5 text-[13px] text-slate-500 flex items-start gap-2 max-w-2xl">
          <Info className="h-4 w-4 mt-px flex-shrink-0 text-slate-400" />
          <span>
            The live popup appears on the <span className="font-medium text-slate-700">{site?.domain}</span> homepage
            after its delay. Only one popup can be live at a time. Changes show on the website straight away — no deploy needed.
          </span>
        </p>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => <div key={i} className="h-72 rounded-xl bg-slate-100 animate-pulse" />)}
          </div>
        ) : loadError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700 flex items-center justify-between gap-4">
            <span>Couldn’t load popups. Check your connection and permissions.</span>
            <Button variant="secondary" size="sm" onClick={load}>Retry</Button>
          </div>
        ) : popups.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white py-16 px-6 flex flex-col items-center text-center">
            <div className="w-11 h-11 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-4">
              <Megaphone className="h-5 w-5" />
            </div>
            <p className="font-medium text-slate-900">No popups yet</p>
            <p className="text-sm text-slate-500 mt-1 max-w-sm">
              Add an image and a link, switch it on, and it shows on {site?.domain} within seconds.
            </p>
            <Button className="mt-5" onClick={() => setModal('new')}>
              <Plus className="h-4 w-4" /> Create your first popup
            </Button>
          </div>
        ) : (
          <>
            {!live && (
              <div className="mb-4 flex items-center gap-2 bg-amber-50 border border-amber-200/70 rounded-lg px-4 py-2.5 text-[13px] text-amber-800">
                No popup is live — switch one on to show it on the website.
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {popups.map(p => (
                <PopupCard
                  key={p.id}
                  popup={p}
                  onEdit={setModal}
                  onDelete={handleDelete}
                  onPreview={setPreview}
                  onToggleActive={handleToggleActive}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {modal && (
        <PopupModal
          popup={modal === 'new' ? null : modal}
          siteId={siteId}
          onClose={() => setModal(null)}
          onSaved={handleSave}
        />
      )}

      {preview && <PreviewModal popup={preview} onClose={() => setPreview(null)} />}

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
