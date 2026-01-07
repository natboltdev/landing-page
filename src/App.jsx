import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/shared/ProtectedRoute'
import AdminLayout from './components/admin/AdminLayout'

// Public Pages
import LandingPage from './pages/public/LandingPage'

// Admin Pages
import Login from './pages/admin/Login'
import Dashboard from './pages/admin/Dashboard'
import GarageApprovals from './pages/admin/GarageApprovals'
import GarageOnboarding from './pages/admin/GarageOnboarding'

// Placeholder pages
function ComingSoon({ title }) {
  return (
    <div style={{ padding: '40px', textAlign: 'center' }}>
      <h2>{title}</h2>
      <p style={{ color: 'var(--text-muted)' }}>This page is coming soon...</p>
    </div>
  )
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />

          {/* Admin Login (Public) */}
          <Route path="/admin/login" element={<Login />} />

          {/* Protected Admin Routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<Dashboard />} />
              <Route path="/admin/garage-onboarding" element={<GarageOnboarding />} />
              <Route path="/admin/garage-approvals" element={<GarageApprovals />} />
              <Route path="/admin/garages" element={<ComingSoon title="Garages" />} />
              <Route path="/admin/bookings" element={<ComingSoon title="Bookings" />} />
              <Route path="/admin/customers" element={<ComingSoon title="Customers" />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
