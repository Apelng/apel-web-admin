const CLOUD_NAME    = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET

export async function uploadToCloudinary(file, folder = 'apel-admin') {
  const form = new FormData()
  form.append('file', file)
  form.append('upload_preset', UPLOAD_PRESET)
  form.append('folder', folder)

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
    { method: 'POST', body: form }
  )
  if (!res.ok) throw new Error('Cloudinary upload failed')
  return res.json()
}

// For documents (PDF, Word, Excel…). `auto` lets Cloudinary pick the right kind for each file.
// Rejects with Cloudinary's own message (e.g. "File format not allowed") so the admin can see why.
export async function uploadFileToCloudinary(file, folder = 'apel-admin') {
  const form = new FormData()
  form.append('file', file)
  form.append('upload_preset', UPLOAD_PRESET)
  form.append('folder', folder)

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`,
    { method: 'POST', body: form }
  )
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new Error(body?.error?.message || 'Cloudinary upload failed')
  }
  return res.json()
}

export function cloudinaryUrl(publicId, opts = {}) {
  const { w, h, crop = 'fill', q = 'auto', f = 'auto' } = opts
  const transforms = [
    w && `w_${w}`,
    h && `h_${h}`,
    w && h && `c_${crop}`,
    `q_${q}`,
    `f_${f}`,
  ].filter(Boolean).join(',')
  return `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/${transforms}/${publicId}`
}
