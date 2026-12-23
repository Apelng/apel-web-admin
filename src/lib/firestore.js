import {
  collection, doc, addDoc, setDoc, updateDoc, deleteDoc,
  getDocs, getDoc, query, orderBy, where, serverTimestamp,
  writeBatch,
} from 'firebase/firestore'
import { db } from './firebase'

// ─── helpers ────────────────────────────────────────────────────────────────

const siteCol  = (siteId, col) => collection(db, 'sites', siteId, col)
const siteDoc  = (siteId, col, id) => doc(db, 'sites', siteId, col, id)

function snap(d) {
  return d.exists() ? { id: d.id, ...d.data() } : null
}
function snaps(qs) {
  return qs.docs.map(d => ({ id: d.id, ...d.data() }))
}

// ─── gallery ────────────────────────────────────────────────────────────────

export async function getGallery(siteId) {
  const q = query(siteCol(siteId, 'gallery'), orderBy('order', 'asc'))
  return snaps(await getDocs(q))
}

export async function addGalleryImage(siteId, data) {
  return addDoc(siteCol(siteId, 'gallery'), {
    ...data,
    createdAt: serverTimestamp(),
  })
}

export async function updateGalleryImage(siteId, imageId, data) {
  return updateDoc(siteDoc(siteId, 'gallery', imageId), data)
}

export async function deleteGalleryImage(siteId, imageId) {
  return deleteDoc(siteDoc(siteId, 'gallery', imageId))
}

export async function deleteGalleryImages(siteId, imageIds) {
  const batch = writeBatch(db)
  imageIds.forEach(id => batch.delete(siteDoc(siteId, 'gallery', id)))
  return batch.commit()
}

export async function renameCategoryImages(siteId, oldName, newName) {
  const q    = query(siteCol(siteId, 'gallery'), where('category', '==', oldName))
  const snap = await getDocs(q)
  const batch = writeBatch(db)
  snap.docs.forEach(d => batch.update(d.ref, { category: newName }))
  return batch.commit()
}

// ─── blog ────────────────────────────────────────────────────────────────────

export async function getBlogPosts(siteId, statusFilter = null) {
  let q = query(siteCol(siteId, 'blog'), orderBy('createdAt', 'desc'))
  if (statusFilter) {
    q = query(siteCol(siteId, 'blog'), where('status', '==', statusFilter), orderBy('createdAt', 'desc'))
  }
  return snaps(await getDocs(q))
}

export async function getBlogPost(siteId, postId) {
  return snap(await getDoc(siteDoc(siteId, 'blog', postId)))
}

export async function createBlogPost(siteId, data) {
  return addDoc(siteCol(siteId, 'blog'), {
    ...data,
    status: data.status || 'draft',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

export async function updateBlogPost(siteId, postId, data) {
  return updateDoc(siteDoc(siteId, 'blog', postId), {
    ...data,
    updatedAt: serverTimestamp(),
  })
}

export async function deleteBlogPost(siteId, postId) {
  return deleteDoc(siteDoc(siteId, 'blog', postId))
}

// ─── pages ───────────────────────────────────────────────────────────────────

export async function getPages(siteId) {
  return snaps(await getDocs(siteCol(siteId, 'pages')))
}

export async function getPage(siteId, pageId) {
  return snap(await getDoc(siteDoc(siteId, 'pages', pageId)))
}

export async function savePage(siteId, pageId, data) {
  return setDoc(siteDoc(siteId, 'pages', pageId), {
    ...data,
    updatedAt: serverTimestamp(),
  }, { merge: true })
}

// ─── team ────────────────────────────────────────────────────────────────────

export async function getTeam(siteId) {
  const q = query(siteCol(siteId, 'team'), orderBy('order', 'asc'))
  return snaps(await getDocs(q))
}

export async function addTeamMember(siteId, data) {
  return addDoc(siteCol(siteId, 'team'), {
    ...data,
    createdAt: serverTimestamp(),
  })
}

export async function updateTeamMember(siteId, memberId, data) {
  return updateDoc(siteDoc(siteId, 'team', memberId), data)
}

export async function deleteTeamMember(siteId, memberId) {
  return deleteDoc(siteDoc(siteId, 'team', memberId))
}

// ─── popups ───────────────────────────────────────────────────────────────────

export async function getPopups(siteId) {
  const q = query(siteCol(siteId, 'popups'), orderBy('createdAt', 'desc'))
  return snaps(await getDocs(q))
}

export async function addPopup(siteId, data) {
  return addDoc(siteCol(siteId, 'popups'), {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

export async function updatePopup(siteId, popupId, data) {
  return updateDoc(siteDoc(siteId, 'popups', popupId), {
    ...data,
    updatedAt: serverTimestamp(),
  })
}

export async function deletePopup(siteId, popupId) {
  return deleteDoc(siteDoc(siteId, 'popups', popupId))
}

// Only one popup should be active at a time — deactivate all others in a batch
export async function setActivePopup(siteId, activeId) {
  const all   = await getPopups(siteId)
  const batch = writeBatch(db)
  all.forEach(p => {
    batch.update(siteDoc(siteId, 'popups', p.id), { active: p.id === activeId })
  })
  return batch.commit()
}

// ─── clients ─────────────────────────────────────────────────────────────────
// sites/<site>/clients/<slug>        one company. The document id IS its web address
//                                    (client.html?c=<slug>), so it never changes.
// sites/<site>/clientDocs/<auto id>  one downloadable file, linked by clientId (= the slug).

export async function getClients(siteId) {
  const list = snaps(await getDocs(siteCol(siteId, 'clients')))
  return list.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), undefined, { sensitivity: 'base' }))
}

export async function getClient(siteId, clientId) {
  return snap(await getDoc(siteDoc(siteId, 'clients', clientId)))
}

export async function createClient(siteId, clientId, data) {
  const ref = siteDoc(siteId, 'clients', clientId)
  if ((await getDoc(ref)).exists()) throw new Error('exists')
  return setDoc(ref, { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
}

export async function updateClient(siteId, clientId, data) {
  return updateDoc(siteDoc(siteId, 'clients', clientId), { ...data, updatedAt: serverTimestamp() })
}

// Removes the company and every file record that belongs to it.
// (The uploaded files themselves stay in Cloudinary.)
export async function deleteClient(siteId, clientId) {
  const files = await getClientDocs(siteId, clientId)
  const refs  = [...files.map(f => siteDoc(siteId, 'clientDocs', f.id)), siteDoc(siteId, 'clients', clientId)]
  for (let i = 0; i < refs.length; i += 400) {
    const batch = writeBatch(db)
    refs.slice(i, i + 400).forEach(r => batch.delete(r))
    await batch.commit()
  }
}

// Adds the clients in `seeds` that are not there yet. Returns how many were added.
export async function importClients(siteId, seeds) {
  const have  = new Set((await getClients(siteId)).map(c => c.id))
  const toAdd = seeds.filter(s => !have.has(s.id))
  for (let i = 0; i < toAdd.length; i += 400) {
    const batch = writeBatch(db)
    toAdd.slice(i, i + 400).forEach(({ id, ...data }) => {
      batch.set(siteDoc(siteId, 'clients', id), {
        ...data, published: true, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })
    })
    await batch.commit()
  }
  return toAdd.length
}

export async function getClientDocs(siteId, clientId) {
  const q = query(siteCol(siteId, 'clientDocs'), where('clientId', '==', clientId))
  return snaps(await getDocs(q))
}

// Every file for every client — used for the "N files" counts on the clients list.
export async function getAllClientDocs(siteId) {
  return snaps(await getDocs(siteCol(siteId, 'clientDocs')))
}

// items: [{ category, year, title, fileUrl, fileName, size }]. Returns the saved records.
export async function addClientDocs(siteId, clientId, items) {
  const batch = writeBatch(db)
  const refs  = items.map(item => {
    const ref = doc(siteCol(siteId, 'clientDocs'))
    batch.set(ref, { ...item, clientId, createdAt: serverTimestamp() })
    return ref
  })
  await batch.commit()
  return items.map((item, i) => ({ id: refs[i].id, clientId, ...item }))
}

export async function updateClientDoc(siteId, docId, data) {
  return updateDoc(siteDoc(siteId, 'clientDocs', docId), data)
}

export async function deleteClientDoc(siteId, docId) {
  return deleteDoc(siteDoc(siteId, 'clientDocs', docId))
}
