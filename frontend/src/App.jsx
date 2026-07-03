import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout           from './components/layout/Layout'
import Dashboard        from './pages/Dashboard'
import NewPolicy        from './pages/NewPolicy'
import CustomPolicyPage from './pages/CustomPolicyPage'
import GeneratePage     from './pages/GeneratePage'
import EditorPage       from './pages/EditorPage'
import ExportPage       from './pages/ExportPage'
import ProjectsPage     from './pages/ProjectsPage'
import FavoritesPage    from './pages/FavoritesPage'
import ArchivedPage     from './pages/ArchivedPage'
import SettingsPage     from './pages/SettingsPage'
import ProfilePage      from './pages/ProfilePage'
import NotificationsPage from './pages/NotificationsPage'
import AssistantPage    from './pages/AssistantPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/"                                  element={<Dashboard />} />
          <Route path="/projects"                          element={<ProjectsPage />} />
          <Route path="/favorites"                         element={<FavoritesPage />} />
          <Route path="/archived"                          element={<ArchivedPage />} />
          <Route path="/assistant"                         element={<AssistantPage />} />
          <Route path="/new/custom"                        element={<CustomPolicyPage />} />
          <Route path="/new/:policyType"                   element={<NewPolicy />} />
          <Route path="/generate/:projectName/:policyType" element={<GeneratePage />} />
          <Route path="/editor/:projectName/:policyType"   element={<EditorPage />} />
          <Route path="/export/:projectName/:policyType"   element={<ExportPage />} />
          <Route path="/settings"                          element={<SettingsPage />} />
          <Route path="/profile"                           element={<ProfilePage />} />
          <Route path="/notifications"                     element={<NotificationsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
