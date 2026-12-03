import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppProvider } from './context/AppContext'
import { BootstrapGate } from './components/ui/BootstrapGate'
import { AppLayout } from './components/layout/AppLayout'
import { Dashboard } from './pages/Dashboard'
import { Profile } from './pages/Profile'
import { SkillsAssessment } from './pages/SkillsAssessment'
import { GapAnalysis } from './pages/GapAnalysis'
import { Roadmap } from './pages/Roadmap'
import { Projects } from './pages/Projects'
import { Resources } from './pages/Resources'
import { Certificates } from './pages/Certificates'
import { Settings } from './pages/Settings'
import { Login } from './pages/Login'
import { Register } from './pages/Register'
import { ResumeImport } from './pages/ResumeImport'

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<BootstrapGate />}>
            <Route element={<AppLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="profile" element={<Profile />} />
              <Route path="skills" element={<SkillsAssessment />} />
              <Route path="resume-import" element={<ResumeImport />} />
              <Route path="gap-analysis" element={<GapAnalysis />} />
              <Route path="roadmap" element={<Roadmap />} />
              <Route path="projects" element={<Projects />} />
              <Route path="resources" element={<Resources />} />
              <Route path="certificates" element={<Certificates />} />
              <Route path="settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  )
}