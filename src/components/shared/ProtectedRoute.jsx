import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export default function ProtectedRoute() {
  const { user, adminUser, loading } = useAuth()

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        fontSize: '1.125rem',
        color: 'var(--text-muted)'
      }}>
        Loading...
      </div>
    )
  }

  if (!user || !adminUser) {
    return <Navigate to="/admin/login" replace />
  }

  return <Outlet />
}
