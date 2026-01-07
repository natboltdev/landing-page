import { useAuth } from '../../context/AuthContext'
import { useNavigate } from 'react-router-dom'

export default function Header() {
  const { adminUser, signOut } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    try {
      await signOut()
      navigate('/admin/login')
    } catch (error) {
      console.error('Sign out error:', error)
    }
  }

  return (
    <header className="admin-header">
      <div className="header-content">
        <h1 className="page-title">Dashboard</h1>

        <div className="header-actions">
          {adminUser && (
            <div className="user-info">
              <span className="user-name">{adminUser.name}</span>
              <span className="user-role">{adminUser.role}</span>
            </div>
          )}
          <button onClick={handleSignOut} className="btn btn-secondary btn-sm">
            Sign Out
          </button>
        </div>
      </div>
    </header>
  )
}
