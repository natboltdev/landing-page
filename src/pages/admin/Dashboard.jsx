import { Link } from 'react-router-dom'
import './Dashboard.css'

export default function Dashboard() {
  return (
    <div className="dashboard">
      <div className="dashboard-stats">
        <div className="stat-card">
          <div className="stat-icon">🏪</div>
          <div className="stat-info">
            <h3>Pending Approvals</h3>
            <p className="stat-value">-</p>
            <Link to="/admin/garage-approvals" className="stat-link">
              View All →
            </Link>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">✅</div>
          <div className="stat-info">
            <h3>Active Garages</h3>
            <p className="stat-value">-</p>
            <Link to="/admin/garages" className="stat-link">
              View All →
            </Link>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">📝</div>
          <div className="stat-info">
            <h3>Today's Bookings</h3>
            <p className="stat-value">-</p>
            <Link to="/admin/bookings" className="stat-link">
              View All →
            </Link>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">👥</div>
          <div className="stat-info">
            <h3>Total Customers</h3>
            <p className="stat-value">-</p>
            <Link to="/admin/customers" className="stat-link">
              View All →
            </Link>
          </div>
        </div>
      </div>

      <div className="dashboard-section">
        <h2>Quick Actions</h2>
        <div className="quick-actions">
          <Link to="/admin/garage-onboarding" className="action-card">
            <span className="action-icon">➕</span>
            <h3>Onboard New Garage</h3>
            <p>Fill and submit new garage application</p>
          </Link>

          <Link to="/admin/garage-approvals" className="action-card">
            <span className="action-icon">✅</span>
            <h3>Review Garage Applications</h3>
            <p>Approve or reject pending garage applications</p>
          </Link>

          <Link to="/admin/bookings" className="action-card">
            <span className="action-icon">📝</span>
            <h3>Manage Bookings</h3>
            <p>View and update service bookings</p>
          </Link>
        </div>
      </div>
    </div>
  )
}
