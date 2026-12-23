import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { getBlogPost, createBlogPost, updateBlogPost } from '@/lib/firestore'
import { uploadToCloudinary } from '@/lib/cloudinary'
import { getSite } from '@/lib/sites'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { Input, Textarea, Select } from '@/components/ui/Input'
import { RichEditor } from '@/components/ui/RichEditor'
import { Card, CardBody } from '@/components/ui/Card'
import { useToast } from '@/components/ui/Toast'
import { Save, ArrowLeft, Upload, X } from 'lucide-react'

// TipTap's "empty" document
const isEmptyHtml = html => !html || html.replace(/<p>\s*<\/p>/g, '').trim() === ''

export default function BlogEditor() {
  const { siteId, postId } = useParams()
  const navigate = useNavigate()
  const site     = getSite(siteId)
  const toast    = useToast()
  const isNew    = !postId

  const [content, setContent]               = useState('')
  const [coverImage, setCoverImage]         = useState('')
  const [coverUploading, setCoverUploading] = useState(false)
  const [saving, setSaving]                 = useState(false)
  const [loaded, setLoaded]                 = useState(isNew)
  // The date a post first went live — kept across edits so ordering on the site is stable.
  const [publishedAt, setPublishedAt]       = useState(null)

  const { register, handleSubmit, reset, formState: { errors } } = useForm({ defaultValues: { status: 'draft' } })

  useEffect(() => {
    if (isNew) return
    getBlogPost(siteId, postId)
      .then(post => {
        if (!post) { toast('That post no longer exists.', 'error'); navigate(`/sites/${siteId}/blog`); return }
        reset({
          title:   post.title,
          excerpt: post.excerpt,
          tags:    post.tags?.join(', '),
          status:  post.status || 'draft',
        })
        setContent(post.content || '')
        setCoverImage(post.coverImage || '')
        setPublishedAt(post.publishedAt || null)
        setLoaded(true)
      })
      .catch(e => { console.error(e); toast('Could not load the post.', 'error') })
  }, [siteId, postId])

  async function uploadCover(e) {
    const file = e.target.files[0]
    if (!file) return
    setCoverUploading(true)
    try {
      const res = await uploadToCloudinary(file, `apel-admin/${siteId}/blog-covers`)
      setCoverImage(res.secure_url)
    } catch {
      toast('Cover upload failed. Please try again.', 'error')
    } finally {
      setCoverUploading(false)
    }
  }

  async function onSubmit(data) {
    if (data.status === 'published' && isEmptyHtml(content)) {
      toast('Add some content before publishing.', 'error')
      return
    }
    setSaving(true)
    try {
      const payload = {
        title:      data.title.trim(),
        excerpt:    data.excerpt?.trim() || '',
        tags:       data.tags ? data.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        status:     data.status,
        content,
        coverImage,
        // Stamp the publish date the first time a post goes live (new OR previously a draft).
        ...(data.status === 'published' && !publishedAt && { publishedAt: new Date().toISOString() }),
      }
      if (isNew) await createBlogPost(siteId, payload)
      else       await updateBlogPost(siteId, postId, payload)
      toast(data.status === 'published' ? 'Post saved and published' : 'Draft saved')
      navigate(`/sites/${siteId}/blog`)
    } catch (e) {
      console.error(e)
      toast('Could not save the post. Please try again.', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow={site?.name}
        title={isNew ? 'New post' : 'Edit post'}
        actions={
          <>
            <Button variant="secondary" onClick={() => navigate(`/sites/${siteId}/blog`)}>
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
            <Button onClick={handleSubmit(onSubmit)} loading={saving} disabled={!loaded}>
              <Save className="h-4 w-4" /> Save
            </Button>
          </>
        }
      />

      <div className="px-5 sm:px-8 py-6 max-w-6xl grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Main content */}
        <div className="xl:col-span-2 flex flex-col gap-5">
          <Card>
            <CardBody className="flex flex-col gap-4">
              <Input
                label="Title"
                placeholder="Post title"
                error={errors.title?.message}
                {...register('title', { required: 'Title is required', validate: v => v.trim() !== '' || 'Title is required' })}
              />
              <Textarea
                label="Summary"
                hint="shown on the blog page"
                rows={3}
                placeholder="One or two sentences that make people want to read it"
                {...register('excerpt')}
              />
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <span className="field-label mb-2 block">Content</span>
              {loaded && <RichEditor value={content} onChange={setContent} siteId={siteId} />}
            </CardBody>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="flex flex-col gap-5">
          <Card>
            <CardBody className="flex flex-col gap-4">
              <Select label="Status" {...register('status')}>
                <option value="draft">Draft — not visible on the site</option>
                <option value="published">Published — live on the site</option>
              </Select>
              <Input
                label="Tags"
                hint="comma-separated"
                placeholder="Market Update, Investing"
                {...register('tags')}
              />
              <p className="-mt-2 text-xs text-slate-400">The first tag is shown as the post’s category on the blog page.</p>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <span className="field-label mb-2 block">Cover image</span>
              {coverImage ? (
                <div className="relative group">
                  <img src={coverImage} alt="Cover" className="w-full h-40 object-cover rounded-lg bg-slate-100" />
                  <button
                    type="button"
                    onClick={() => setCoverImage('')}
                    aria-label="Remove cover image"
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/95 text-slate-700 flex items-center justify-center shadow-sm hover:bg-white transition-colors"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center gap-2 border border-dashed border-slate-300 rounded-lg p-6 cursor-pointer hover:border-slate-400 hover:bg-slate-50 transition-colors">
                  {coverUploading ? (
                    <svg className="animate-spin h-5 w-5 text-brand-600" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                  ) : (
                    <>
                      <Upload className="h-5 w-5 text-slate-400" />
                      <span className="text-[13px] text-slate-500">Click to upload a cover image</span>
                    </>
                  )}
                  <input type="file" accept="image/*" className="hidden" onChange={uploadCover} disabled={coverUploading} />
                </label>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  )
}
