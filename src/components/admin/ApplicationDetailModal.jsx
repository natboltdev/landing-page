import { useState } from 'react'
import { supabase } from '../../supabase'
import { useAuth } from '../../context/AuthContext'
import './ApplicationDetailModal.css'

export default function ApplicationDetailModal({ application, onClose, onApprovalComplete }) {
  const [activeTab, setActiveTab] = useState('owner')
  const [loading, setLoading] = useState(false)
  const [rejectionReason, setRejectionReason] = useState('')
  const [showRejectForm, setShowRejectForm] = useState(false)
  const { adminUser } = useAuth()

  const handleApprove = async () => {
    if (!confirm('This will approve the garage and make it LIVE. Continue?')) return

    setLoading(true)
    try {
      // Call the atomic approval RPC function
      const { data, error } = await supabase.rpc('approve_garage_application_atomic', {
        application_id: application.id,
        reviewed_by: adminUser?.email || 'admin'
      })

      if (error) throw error

      alert('Garage approved successfully!')
      onApprovalComplete()
    } catch (error) {
      console.error('Approval error:', error)
      alert(`Failed to approve: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      alert('Please provide a rejection reason')
      return
    }

    if (!confirm('Are you sure you want to reject this application?')) return

    setLoading(true)
    try {
      const { error } = await supabase
        .from('unified_garage_applications')
        .update({
          application_status: 'rejected',
          review_notes: rejectionReason,
          reviewed_at: new Date().toISOString(),
          reviewed_by: adminUser?.email || 'admin'
        })
        .eq('id', application.id)

      if (error) throw error

      alert('Application rejected')
      onApprovalComplete()
    } catch (error) {
      console.error('Rejection error:', error)
      alert(`Failed to reject: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  const tabs = [
    { id: 'owner', label: 'Owner Info', icon: '👤' },
    { id: 'business', label: 'Business', icon: '🏪' },
    { id: 'services', label: 'Services', icon: '🔧' },
    { id: 'documents', label: 'Documents', icon: '📄' },
    { id: 'bank', label: 'Bank Details', icon: '🏦' },
  ]

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>{application.garage_name}</h2>
            <p className="modal-subtitle">Application ID: {application.id}</p>
          </div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="modal-tabs">
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={activeTab === tab.id ? 'modal-tab active' : 'modal-tab'}
              onClick={() => setActiveTab(tab.id)}
            >
              <span className="tab-icon">{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="modal-body">
          {activeTab === 'owner' && (
            <div className="tab-content">
              <h3>Owner Information</h3>
              <div className="detail-grid">
                <div className="detail-item">
                  <label>Full Name</label>
                  <p>{application.owner_full_name}</p>
                </div>
                <div className="detail-item">
                  <label>Mobile Number</label>
                  <p>{application.owner_mobile_number}</p>
                </div>
                <div className="detail-item">
                  <label>Email</label>
                  <p>{application.owner_email_address || 'Not provided'}</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'business' && (
            <div className="tab-content">
              <h3>Business Details</h3>
              <div className="detail-grid">
                <div className="detail-item full-width">
                  <label>Garage Name</label>
                  <p>{application.garage_name}</p>
                </div>
                <div className="detail-item full-width">
                  <label>Tagline</label>
                  <p>{application.tagline || 'Not provided'}</p>
                </div>
                <div className="detail-item full-width">
                  <label>Description</label>
                  <p>{application.description || 'Not provided'}</p>
                </div>
                <div className="detail-item">
                  <label>Address Line 1</label>
                  <p>{application.address_line1}</p>
                </div>
                <div className="detail-item">
                  <label>Address Line 2</label>
                  <p>{application.address_line2 || 'Not provided'}</p>
                </div>
                <div className="detail-item">
                  <label>City</label>
                  <p>{application.city}</p>
                </div>
                <div className="detail-item">
                  <label>State</label>
                  <p>{application.state}</p>
                </div>
                <div className="detail-item">
                  <label>Pincode</label>
                  <p>{application.pincode}</p>
                </div>
                <div className="detail-item">
                  <label>Capacity</label>
                  <p>{application.capacity} vehicles</p>
                </div>
                <div className="detail-item">
                  <label>Experience</label>
                  <p>{application.experience_years} years</p>
                </div>
                <div className="detail-item">
                  <label>Mechanics Count</label>
                  <p>{application.mechanics_count}</p>
                </div>
                <div className="detail-item">
                  <label>Vehicle Type</label>
                  <p>{application.vehicle_type}</p>
                </div>
                <div className="detail-item">
                  <label>Doorstep Service</label>
                  <p>{application.doorstep_service_available ? 'Yes' : 'No'}</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'services' && (
            <div className="tab-content">
              <h3>Services & Pricing</h3>
              <div className="detail-item full-width">
                <label>Services Offered</label>
                {application.services_pricing && (
                  <div className="services-list">
                    {JSON.parse(application.services_pricing).map((service, idx) => (
                      <div key={idx} className="service-item">
                        <span>{service.serviceId || service.name}</span>
                        <span className="service-price">₹{service.price}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="detail-item full-width">
                <label>Supported Brands</label>
                <p>{JSON.parse(application.supported_brands || '[]').join(', ')}</p>
              </div>
              <div className="detail-item full-width">
                <label>Specializations</label>
                <p>{JSON.parse(application.specializations || '[]').join(', ')}</p>
              </div>
            </div>
          )}

          {activeTab === 'documents' && (
            <div className="tab-content">
              <h3>KYC Documents</h3>
              <div className="documents-grid">
                <div className="document-card">
                  <h4>Business License</h4>
                  <p className="doc-number">{application.business_license_no || 'Not provided'}</p>
                  {application.business_license_url && (
                    <a href={application.business_license_url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                      View Document
                    </a>
                  )}
                </div>
                <div className="document-card">
                  <h4>Driving License</h4>
                  <p className="doc-number">****-****-{application.driving_license_no?.slice(-4)}</p>
                  {application.driving_license_url && (
                    <a href={application.driving_license_url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                      View Document
                    </a>
                  )}
                </div>
                <div className="document-card">
                  <h4>Aadhar Card</h4>
                  <p className="doc-number">****-****-{application.aadhar_card_no?.slice(-4)}</p>
                  {application.aadhar_card_url && (
                    <a href={application.aadhar_card_url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                      View Document
                    </a>
                  )}
                </div>
                {application.pan_card_no && (
                  <div className="document-card">
                    <h4>PAN Card</h4>
                    <p className="doc-number">{application.pan_card_no}</p>
                    {application.pan_card_url && (
                      <a href={application.pan_card_url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                        View Document
                      </a>
                    )}
                  </div>
                )}
                {application.gstin && (
                  <div className="document-card">
                    <h4>GSTIN</h4>
                    <p className="doc-number">{application.gstin}</p>
                    {application.gst_certificate_url && (
                      <a href={application.gst_certificate_url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                        View Certificate
                      </a>
                    )}
                  </div>
                )}
              </div>
              <div className="detail-item full-width" style={{ marginTop: 'var(--space-2xl)' }}>
                <h4>Shop Photos</h4>
                <div className="shop-photos">
                  {application.shop_photo1 && <img src={application.shop_photo1} alt="Shop 1" />}
                  {application.shop_photo2 && <img src={application.shop_photo2} alt="Shop 2" />}
                  {application.shop_photo3 && <img src={application.shop_photo3} alt="Shop 3" />}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'bank' && (
            <div className="tab-content">
              <h3>Bank Account Details</h3>
              <div className="detail-grid">
                <div className="detail-item">
                  <label>Account Holder Name</label>
                  <p>{application.bank_account_holder_name || 'Not provided'}</p>
                </div>
                <div className="detail-item">
                  <label>Account Number</label>
                  <p>****{application.bank_account_number?.slice(-4) || 'Not provided'}</p>
                </div>
                <div className="detail-item">
                  <label>IFSC Code</label>
                  <p>{application.bank_ifsc_code || 'Not provided'}</p>
                </div>
                <div className="detail-item">
                  <label>Branch Name</label>
                  <p>{application.bank_branch_name || 'Not provided'}</p>
                </div>
                {application.bank_passbook_url && (
                  <div className="detail-item full-width">
                    <a href={application.bank_passbook_url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
                      View Passbook/Cancelled Cheque
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {application.application_status === 'pending' && (
          <div className="modal-footer">
            {!showRejectForm ? (
              <>
                <button
                  className="btn btn-secondary"
                  onClick={() => setShowRejectForm(true)}
                  disabled={loading}
                >
                  Reject
                </button>
                <button
                  className="btn btn-primary"
                  onClick={handleApprove}
                  disabled={loading}
                >
                  {loading ? 'Approving...' : 'Approve & Go Live'}
                </button>
              </>
            ) : (
              <div className="reject-form">
                <textarea
                  placeholder="Reason for rejection (required, min 20 characters)"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  rows={3}
                  style={{ width: '100%', marginBottom: 'var(--space-md)' }}
                />
                <div style={{ display: 'flex', gap: 'var(--space-md)' }}>
                  <button
                    className="btn btn-secondary"
                    onClick={() => setShowRejectForm(false)}
                    disabled={loading}
                  >
                    Cancel
                  </button>
                  <button
                    className="btn"
                    style={{ background: 'var(--error)', color: 'white' }}
                    onClick={handleReject}
                    disabled={loading || rejectionReason.length < 20}
                  >
                    {loading ? 'Rejecting...' : 'Confirm Rejection'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
