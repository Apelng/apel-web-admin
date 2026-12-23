import { Routes, Route, Navigate, Outlet, useParams } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { getSite } from '@/lib/sites'
import { AppLayout } from '@/components/layout/AppLayout'
import Login      from '@/pages/Login'
import Dashboard  from '@/pages/Dashboard'
import Settings   from '@/pages/Settings'
import BlogList   from '@/pages/sites/BlogList'
import BlogEditor from '@/pages/sites/BlogEditor'
import Gallery    from '@/pages/sites/Gallery'
import Pages      from '@/pages/sites/Pages'
import Team       from '@/pages/sites/Team'
import Popups     from '@/pages/sites/Popups'
import Clients    from '@/pages/sites/Clients'
import ClientEditor from '@/pages/sites/ClientEditor'

function RequireAuth({ children }) {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <svg className="animate-spin h-8 w-8 text-brand-600" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
        </svg>
      </div>
    )
  }
  return user ? children : <Navigate to="/login" replace />
}

// A section only exists for the sites that list it in `features` (see lib/sites.js).
// Typing a URL for a section the site doesn't have sends you back to the dashboard.
function RequireFeature({ feature }) {
  const { siteId } = useParams()
  return getSite(siteId)?.features.includes(feature) ? <Outlet /> : <Navigate to="/dashboard" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route path="/" element={
        <RequireAuth>
          <AppLayout />
        </RequireAuth>
      }>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="settings"  element={<Settings />} />

        <Route path="sites/:siteId">
          <Route path="blog" element={<RequireFeature feature="blog" />}>
            <Route index             element={<BlogList />} />
            <Route path="new"        element={<BlogEditor />} />
            <Route path=":postId/edit" element={<BlogEditor />} />
          </Route>
          <Route path="gallery" element={<RequireFeature feature="gallery" />}>
            <Route index element={<Gallery />} />
          </Route>
          <Route path="clients" element={<RequireFeature feature="clients" />}>
            <Route index element={<Clients />} />
            <Route path=":clientId" element={<ClientEditor />} />
          </Route>
          <Route path="pages" element={<RequireFeature feature="pages" />}>
            <Route index element={<Pages />} />
          </Route>
          <Route path="team" element={<RequireFeature feature="team" />}>
            <Route index element={<Team />} />
          </Route>
          <Route path="popups" element={<RequireFeature feature="popups" />}>
            <Route index element={<Popups />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
