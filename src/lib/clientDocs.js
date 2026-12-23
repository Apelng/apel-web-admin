// Shared bits for the Clients section.

// The categories offered when adding a document. Keep this order in step with
// CATEGORY_ORDER in the website's js/apel-clients.js (it decides how the page lists them).
// An admin can also type a category of their own ("Other…").
export const DOC_CATEGORIES = [
  'Annual Reports',
  'EGM Reports',
  'Proxy Forms',
  'AGM Notices',
  'EGM Notices',
  'Explanatory Notes',
  'Rights Issue',
  'Bonus History',
]

// Suggestions only — the sector is free text and optional.
export const SECTOR_SUGGESTIONS = [
  'Insurance', 'Banking & Finance', 'Funds', 'Sukuk & SPV', 'Consumer goods',
  'Industrial', 'Technology', 'Real estate', 'Oil & gas', 'Agriculture',
]

// PDFs and the usual Office files.
export const ACCEPTED_FILES = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.csv'
export const MAX_FILE_MB = 10

const MIN_YEAR = 1990

// Newest first, including next year (reports are often filed ahead of the year they cover).
export function yearOptions() {
  const top = new Date().getFullYear() + 1
  return Array.from({ length: top - MIN_YEAR + 1 }, (_, i) => top - i)
}

// "Lasaco Assurance Plc" -> "lasaco-assurance-plc". This becomes the client's web address.
export function slugify(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '')
}

export function fileExt(name = '') {
  const m = /\.([a-z0-9]{2,5})$/i.exec(name)
  return m ? m[1].toUpperCase() : ''
}

export function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return ''
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

// "Annual_Report-2024.pdf" -> "Annual Report 2024"
export function titleFromFileName(name = '') {
  return name.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim()
}

export function isHttpUrl(value) {
  try {
    const u = new URL(String(value).trim())
    return u.protocol === 'https:' || u.protocol === 'http:'
  } catch {
    return false
  }
}

export function initials(name = '') {
  const skip = new Set(['plc', 'limited', 'ltd', 'the', 'of', 'and', '&'])
  const words = name.split(/\s+/).filter(w => w && !skip.has(w.toLowerCase()))
  return (words.slice(0, 2).map(w => w[0]).join('') || '?').toUpperCase()
}

// Groups a client's files for display: categories in the website's order, newest year first.
export function groupDocs(docs) {
  const rank = c => { const i = DOC_CATEGORIES.indexOf(c); return i === -1 ? DOC_CATEGORIES.length : i }
  const byCat = {}
  docs.forEach(d => { (byCat[d.category || 'Other documents'] ||= []).push(d) })
  return Object.keys(byCat)
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
    .map(name => ({
      name,
      docs: byCat[name].sort((a, b) =>
        (b.year || 0) - (a.year || 0) || String(a.title || '').localeCompare(String(b.title || ''))),
    }))
}
