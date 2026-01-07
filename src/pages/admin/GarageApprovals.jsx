import { useState, useEffect } from 'react'
import { supabase } from '../../supabase'
import ApplicationDetailModal from '../../components/admin/ApplicationDetailModal'
import './GarageApprovals.css'

export default function GarageApprovals() {
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('pending')
  const [selectedApp, setSelectedApp] = useState(null)
  const [showModal, setShowModal] = useState(false)

  useEffect(() => {
    fetchApplications()
  }, [filter])

  const fetchApplications = async () => {
    try {
      setLoading(true)
      let query = supabase
        .from('unified_garage_applications')
        .select('*')
        .order('submitted_at', { ascending: false })

      if (filter !== 'all') {
        query = query.eq('application_status', filter)
      }

      const { data, error } = await query

      if (error) throw error
      setApplications(data || [])
    } catch (error) {
      console.error('Error fetching applications:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleViewDetails = (app) => {
    setSelectedApp(app)
    setShowModal(true)
  }

  const handleCloseModal = () => {
    setShowModal(false)
    setSelectedApp(null)
  }

  const handleApprovalComplete = () => {
    fetchApplications() // Refresh list
    handleCloseModal()
  }

  const getStatusBadge = (status) => {
    const badges = {
      pending: { label: 'Pending', class: 'status-pending' },
      approved: { label: 'Approved', class: 'status-approved' },
      rejected: { label: 'Rejected', class: 'status-rejected' },
    }
    const badge = badges[status] || badges.pending
    return <span className={`status-badge ${badge.class}`}>{badge.label}</span>
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <div className="garage-approvals">
      <div className="page-header">
        <h1>Garage Applications</h1>
        <div className="filter-tabs">
          <button
            className={filter === 'pending' ? 'tab active' : 'tab'}
            onClick={() => setFilter('pending')}
          >
            Pending
          </button>
          <button
            className={filter === 'approved' ? 'tab active' : 'tab'}
            onClick={() => setFilter('approved')}
          >
            Approved
          </button>
          <button
            className={filter === 'rejected' ? 'tab active' : 'tab'}
            onClick={() => setFilter('rejected')}
          >
            Rejected
          </button>
          <button
            className={filter === 'all' ? 'tab active' : 'tab'}
            onClick={() => setFilter('all')}
          >
            All
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loading-state">Loading applications...</div>
      ) : applications.length === 0 ? (
        <div className="empty-state">
          <p>No applications found</p>
        </div>
      ) : (
        <div className="applications-table-container">
          <table className="applications-table">
            <thead>
              <tr>
                <th>Garage Name</th>
                <th>Owner</th>
                <th>City</th>
                <th>Submitted</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((app) => (
                <tr key={app.id}>
                  <td>
                    <strong>{app.garage_name}</strong>
                  </td>
                  <td>
                    <div>{app.owner_full_name}</div>
                    <div className="text-muted">{app.owner_mobile_number}</div>
                  </td>
                  <td>{app.city}, {app.state}</td>
                  <td>{formatDate(app.submitted_at)}</td>
                  <td>{getStatusBadge(app.application_status)}</td>
                  <td>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => handleViewDetails(app)}
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && selectedApp && (
        <ApplicationDetailModal
          application={selectedApp}
          onClose={handleCloseModal}
          onApprovalComplete={handleApprovalComplete}
        />
      )}
    </div>
  )
}
