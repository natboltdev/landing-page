import { NavLink } from 'react-router-dom'

export default function Sidebar() {
  return (
    <aside className="admin-sidebar">
      <div className="sidebar-header">
        <div className="logo">
          <img src="/icon_orange.png" alt="NatBolt" className="logo-icon" />
          <span className="logo-text">NatBolt</span>
        </div>
        <span className="admin-badge">Admin</span>
      </div>

      <nav className="sidebar-nav">
        <NavLink to="/admin" end className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
          <span className="nav-icon">📊</span>
          <span>Dashboard</span>
        </NavLink>

        <div className="nav-divider"></div>

        <NavLink to="/admin/garage-onboarding" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
          <span className="nav-icon">➕</span>
          <span>Garage Onboarding</span>
        </NavLink>

        <NavLink to="/admin/garage-approvals" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
          <span className="nav-icon">✅</span>
          <span>Garage Approvals</span>
        </NavLink>

        <NavLink to="/admin/garages" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
          <span className="nav-icon">🔧</span>
          <span>Garages</span>
        </NavLink>

        <div className="nav-divider"></div>

        <NavLink to="/admin/bookings" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
          <span className="nav-icon">📝</span>
          <span>Bookings</span>
        </NavLink>

        <NavLink to="/admin/customers" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
          <span className="nav-icon">👥</span>
          <span>Customers</span>
        </NavLink>
      </nav>

      <div className="sidebar-footer">
        <a href="/" className="nav-item">
          <span className="nav-icon">🏠</span>
          <span>Back to Website</span>
        </a>
      </div>
    </aside>
  )
}
