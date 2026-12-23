import { useEffect, useMemo, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getBlogPosts, deleteBlogPost, updateBlogPost } from '@/lib/firestore'
import { getSite } from '@/lib/sites'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { useToast } from '@/components/ui/Toast'
import { ConfirmModal } from '@/components/ui/ConfirmModal'
import { Plus, Pencil, Trash2, Eye, EyeOff, ExternalLink, FileText } from 'lucide-react'
import { format } from 'date-fns'
import { clsx } from 'clsx'

function toDate(v) {
  if (!v) return null
  if (typeof v.toDate === 'function') return v.toDate()
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? null : d
}

const FILTERS = [
  { key: 'all',       label: 'All' },
  { key: 'published', label: 'Published' },
  { key: 'draft',     label: 'Drafts' },
]

export default function BlogList() {
  const { siteId } = useParams()
  const navigate   = useNavigate()
  const site       = getSite(siteId)
  const toast      = useToast()

  const [posts, setPosts]               = useState([])
  const [loading, setLoading]           = useState(true)
  const [loadError, setLoadError]       = useState(false)
  const [filter, setFilter]             = useState('all')
  const [busyId, setBusyId]             = useState(null)
  const [confirmModal, setConfirmModal] = useState(null)

  async function load() {
    setLoading(true)
    setLoadError(false)
    try {
      setPosts(await getBlogPosts(siteId))
    } catch (e) {
      console.error(e)
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [siteId])

  const counts = useMemo(() => ({
    all:       posts.length,
    published: posts.filter(p => p.status === 'published').length,
    draft:     posts.filter(p => p.status !== 'published').length,
  }), [posts])

  const visible = posts.filter(p =>
    filter === 'all' ? true : filter === 'published' ? p.status === 'published' : p.status !== 'published'
  )

  async function toggleStatus(post) {
    const publishing = post.status !== 'published'
    setBusyId(post.id)
    try {
      await updateBlogPost(siteId, post.id, {
        status: publishing ? 'published' : 'draft',
        // keep the original publish date if the post was published before
        ...(publishing && !post.publishedAt && { publishedAt: new Date().toISOString() }),
      })
      toast(publishing ? 'Post published' : 'Post moved to drafts')
      await load()
    } catch (e) {
      console.error(e)
      toast('Could not update the post.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  function handleDelete(post) {
    setConfirmModal({
      title: 'Delete post',
      message: `"${post.title}" will be permanently deleted.`,
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: async () => {
        try {
          await deleteBlogPost(siteId, post.id)
          setPosts(p => p.filter(x => x.id !== post.id))
          toast('Post deleted')
        } catch (e) {
          console.error(e)
          toast('Could not delete the post.', 'error')
        } finally {
          setConfirmModal(null)
        }
      },
    })
  }

  return (
    <div>
      <PageHeader
        eyebrow={site?.name}
        title="Blog"
        subtitle={loading ? ' ' : `${counts.published} published · ${counts.draft} draft${counts.draft !== 1 ? 's' : ''}`}
        actions={
          <Button onClick={() => navigate(`/sites/${siteId}/blog/new`)}>
            <Plus className="h-4 w-4" /> New post
          </Button>
        }
      />

      <div className="px-5 sm:px-8 py-6 max-w-6xl">
        {/* Filter */}
        {!loading && posts.length > 0 && (
          <div className="inline-flex p-0.5 mb-4 rounded-lg bg-slate-100">
            {FILTERS.map(f => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={clsx(
                  'px-3 h-7 rounded-md text-[13px] font-medium transition-colors',
                  filter === f.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                )}
              >
                {f.label}
                <span className="ml-1.5 text-slate-400 font-normal">{counts[f.key]}</span>
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col gap-2">
            {[1, 2, 3].map(i => <div key={i} className="h-[76px] rounded-xl bg-slate-100 animate-pulse" />)}
          </div>
        ) : loadError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700 flex items-center justify-between gap-4">
            <span>Couldn’t load posts. Check your connection and permissions.</span>
            <Button variant="secondary" size="sm" onClick={load}>Retry</Button>
          </div>
        ) : posts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white py-16 px-6 flex flex-col items-center text-center">
            <div className="w-11 h-11 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-4">
              <FileText className="h-5 w-5" />
            </div>
            <p className="font-medium text-slate-900">No posts yet</p>
            <p className="text-sm text-slate-500 mt-1">Write the first post for {site?.name}.</p>
            <Button className="mt-5" onClick={() => navigate(`/sites/${siteId}/blog/new`)}>
              <Plus className="h-4 w-4" /> New post
            </Button>
          </div>
        ) : visible.length === 0 ? (
          <p className="text-sm text-slate-500 py-10 text-center">No {filter === 'draft' ? 'drafts' : 'published posts'}.</p>
        ) : (
          <Card className="overflow-hidden">
            <div className="divide-y divide-slate-100">
              {visible.map(post => {
                const published = post.status === 'published'
                const date = toDate(published ? post.publishedAt : null) || toDate(post.createdAt)
                const liveUrl = published && site?.blogPostPath
                  ? `https://${site.domain}${site.blogPostPath}${post.id}`
                  : null
                return (
                  <div key={post.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50/70 transition-colors">
                    {post.coverImage ? (
                      <img src={post.coverImage} alt="" className="w-16 h-12 object-cover rounded-md flex-shrink-0 bg-slate-100" />
                    ) : (
                      <div className="w-16 h-12 rounded-md bg-slate-100 text-slate-300 flex items-center justify-center flex-shrink-0">
                        <FileText className="h-5 w-5" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <button
                        onClick={() => navigate(`/sites/${siteId}/blog/${post.id}/edit`)}
                        className="block max-w-full text-left font-medium text-sm text-slate-900 hover:text-brand-700 truncate transition-colors"
                      >
                        {post.title || 'Untitled'}
                      </button>
                      {post.excerpt && <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{post.excerpt}</p>}
                      <p className="text-xs text-slate-400 mt-0.5">
                        {date ? format(date, 'd MMM yyyy') : ''}
                        {post.tags?.length > 0 && <span> · {post.tags.slice(0, 3).join(', ')}</span>}
                      </p>
                    </div>

                    <Badge variant={published ? 'published' : 'draft'} className="hidden sm:inline-flex">
                      {published ? 'Published' : 'Draft'}
                    </Badge>

                    <div className="flex items-center">
                      {liveUrl && (
                        <a
                          href={liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="View on site"
                          aria-label="View on site"
                          className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      )}
                      <button
                        onClick={() => toggleStatus(post)}
                        disabled={busyId === post.id}
                        title={published ? 'Unpublish' : 'Publish'}
                        aria-label={published ? 'Unpublish' : 'Publish'}
                        className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors disabled:opacity-40"
                      >
                        {published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                      <button
                        onClick={() => navigate(`/sites/${siteId}/blog/${post.id}/edit`)}
                        title="Edit"
                        aria-label="Edit"
                        className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(post)}
                        title="Delete"
                        aria-label="Delete"
                        className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </Card>
        )}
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
