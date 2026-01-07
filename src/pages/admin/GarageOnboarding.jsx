import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../supabase'
import { useAuth } from '../../context/AuthContext'
import './GarageOnboarding.css'

export default function GarageOnboarding() {
  const navigate = useNavigate()
  const { adminUser } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('owner')
  const [uploadingFiles, setUploadingFiles] = useState({})

  // Database data
  const [serviceCategories, setServiceCategories] = useState([])
  const [allServices, setAllServices] = useState([])
  const [availableBrands, setAvailableBrands] = useState([])
  const [availableSpecializations, setAvailableSpecializations] = useState([])

  // Form state
  const [formData, setFormData] = useState({
    // Owner Information
    owner_full_name: '',
    owner_mobile_number: '',
    owner_email_address: '',

    // Business Information
    garage_name: '',
    tagline: '',
    description: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    pincode: '',
    latitude: null,
    longitude: null,
    location_accuracy_m: null,
    capacity: '',
    experience_years: '',
    mechanics_count: '',
    average_rating: 0,
    doorstep_service_available: true,

    // Services & Specializations
    vehicle_type: 'petrol',

    // KYC Documents
    business_license_no: '',
    business_license_url: '',
    shop_photo1: '',
    shop_photo2: '',
    shop_photo3: '',

    // Bank Details
    bank_account_holder_name: '',
    bank_account_number: '',
    bank_ifsc_code: '',
    bank_branch_name: ''
  })

  // Dynamic arrays
  const [openingHours, setOpeningHours] = useState({
    Monday: { isOpen: true, openTime: '09:00', closeTime: '18:00' },
    Tuesday: { isOpen: true, openTime: '09:00', closeTime: '18:00' },
    Wednesday: { isOpen: true, openTime: '09:00', closeTime: '18:00' },
    Thursday: { isOpen: true, openTime: '09:00', closeTime: '18:00' },
    Friday: { isOpen: true, openTime: '09:00', closeTime: '18:00' },
    Saturday: { isOpen: true, openTime: '09:00', closeTime: '18:00' },
    Sunday: { isOpen: false, openTime: '09:00', closeTime: '18:00' }
  })

  // Services pricing - will be populated from database
  const [servicesPricing, setServicesPricing] = useState([])

  // Brands and specializations (store as IDs)
  const [supportedBrands, setSupportedBrands] = useState([])
  const [newBrand, setNewBrand] = useState('')
  const [brandSearchTerm, setBrandSearchTerm] = useState('')

  const [specializations, setSpecializations] = useState([])
  const [newSpecialization, setNewSpecialization] = useState('')
  const [specSearchTerm, setSpecSearchTerm] = useState('')

  // Fetch data from database on component mount
  useEffect(() => {
    fetchDatabaseData()
  }, [])

  const fetchDatabaseData = async () => {
    try {
      // Fetch service categories
      const { data: categoriesData, error: categoriesError } = await supabase
        .from('service_categories')
        .select('*')
        .eq('is_active', true)
        .order('display_order')

      if (categoriesError) {
        console.error('Categories error:', categoriesError)
        throw categoriesError
      }

      console.log('Categories fetched:', categoriesData)
      setServiceCategories(categoriesData || [])

      // Fetch all services with their categories
      const { data: servicesData, error: servicesError } = await supabase
        .from('services')
        .select('id, name, category_id, base_price, description')
        .eq('is_active', true)
        .order('display_order')

      if (servicesError) {
        console.error('Services error:', servicesError)
        throw servicesError
      }

      console.log('Services fetched:', servicesData)
      setAllServices(servicesData || [])

      // Initialize servicesPricing from all services
      if (servicesData && servicesData.length > 0) {
        const initialPricing = servicesData.map(service => ({
          serviceId: service.id,
          serviceName: service.name,
          categoryId: service.category_id,
          price: service.base_price || 0
        }))
        console.log('Initial pricing:', initialPricing)
        setServicesPricing(initialPricing)
      } else {
        console.warn('No services data available')
      }

      // Fetch brands from brands table (with error handling for missing table)
      const { data: brandsData, error: brandsError } = await supabase
        .from('brands')
        .select('id, name')
        .eq('is_active', true)
        .order('display_order')

      if (brandsError) {
        console.warn('Brands table error (may not exist yet):', brandsError.message)
        console.warn('Please run add_brands_specializations.sql to create the brands table')
        setAvailableBrands([])
      } else {
        console.log('Brands fetched:', brandsData)
        setAvailableBrands(brandsData || [])
      }

      // Fetch specializations from specializations table (with error handling for missing table)
      const { data: specsData, error: specsError } = await supabase
        .from('specializations')
        .select('id, name')
        .eq('is_active', true)
        .order('display_order')

      if (specsError) {
        console.warn('Specializations table error (may not exist yet):', specsError.message)
        console.warn('Please run add_brands_specializations.sql to create the specializations table')
        setAvailableSpecializations([])
      } else {
        console.log('Specializations fetched:', specsData)
        setAvailableSpecializations(specsData || [])
      }
    } catch (err) {
      console.error('Error fetching database data:', err)
      setError(`Failed to load data: ${err.message}`)
    }
  }

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  const handleOpeningHoursChange = (day, field, value) => {
    setOpeningHours(prev => ({
      ...prev,
      [day]: {
        ...prev[day],
        [field]: value
      }
    }))
  }

  const handleServicePriceChange = (serviceId, price) => {
    setServicesPricing(prev => prev.map(service =>
      service.serviceId === serviceId ? { ...service, price: parseFloat(price) || 0 } : service
    ))
  }

  const addBrand = () => {
    if (newBrand && !supportedBrands.includes(parseInt(newBrand))) {
      setSupportedBrands(prev => [...prev, parseInt(newBrand)])
      setNewBrand('')
      setBrandSearchTerm('')
    }
  }

  const removeBrand = (brandId) => {
    setSupportedBrands(prev => prev.filter(b => b !== brandId))
  }

  const addSpecialization = () => {
    if (newSpecialization && !specializations.includes(parseInt(newSpecialization))) {
      setSpecializations(prev => [...prev, parseInt(newSpecialization)])
      setNewSpecialization('')
      setSpecSearchTerm('')
    }
  }

  const removeSpecialization = (specId) => {
    setSpecializations(prev => prev.filter(s => s !== specId))
  }

  // File upload function
  const handleFileUpload = async (e, fieldName) => {
    const file = e.target.files[0]
    if (!file) return

    setUploadingFiles(prev => ({ ...prev, [fieldName]: true }))
    setError('')

    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`
      const filePath = `garage_documents/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('garage-documents')
        .upload(filePath, file)

      if (uploadError) throw uploadError

      const { data: { publicUrl } } = supabase.storage
        .from('garage-documents')
        .getPublicUrl(filePath)

      setFormData(prev => ({
        ...prev,
        [fieldName]: publicUrl
      }))
    } catch (err) {
      console.error('Upload error:', err)
      setError(`Failed to upload ${fieldName}: ${err.message}`)
    } finally {
      setUploadingFiles(prev => ({ ...prev, [fieldName]: false }))
    }
  }

  // Tab navigation - updated for new 5-page structure
  const goToNextTab = () => {
    const tabs = ['owner', 'business', 'opening_hours', 'services', 'kyc_bank']
    const currentIndex = tabs.indexOf(activeTab)
    if (currentIndex < tabs.length - 1) {
      setActiveTab(tabs[currentIndex + 1])
    }
  }

  const goToPreviousTab = () => {
    const tabs = ['owner', 'business', 'opening_hours', 'services', 'kyc_bank']
    const currentIndex = tabs.indexOf(activeTab)
    if (currentIndex > 0) {
      setActiveTab(tabs[currentIndex - 1])
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      // Validate required fields
      if (!formData.owner_full_name || !formData.owner_mobile_number || !formData.garage_name) {
        throw new Error('Please fill all required fields')
      }

      // Prepare data for submission
      const submissionData = {
        ...formData,
        capacity: parseInt(formData.capacity) || 0,
        experience_years: parseInt(formData.experience_years) || 0,
        mechanics_count: parseInt(formData.mechanics_count) || 0,
        opening_hours: openingHours,
        services_pricing: servicesPricing,
        supported_brands: supportedBrands,
        specializations: specializations,
        application_status: 'pending',
        submitted_at: new Date().toISOString()
      }

      const { data, error: submitError } = await supabase
        .from('unified_garage_applications')
        .insert([submissionData])
        .select()

      if (submitError) throw submitError

      alert('Garage application submitted successfully! It will be reviewed soon.')
      navigate('/admin/garage-approvals')
    } catch (err) {
      console.error('Submission error:', err)
      setError(err.message || 'Failed to submit application')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="garage-onboarding">
      <div className="page-header">
        <h1>Garage Onboarding Form</h1>
        <p>Fill in the details to onboard a new garage</p>
      </div>

      {error && (
        <div className="error-banner">
          {error}
        </div>
      )}

      <div className="form-tabs">
        <button
          className={activeTab === 'owner' ? 'tab active' : 'tab'}
          onClick={() => setActiveTab('owner')}
        >
          1. Owner Info
        </button>
        <button
          className={activeTab === 'business' ? 'tab active' : 'tab'}
          onClick={() => setActiveTab('business')}
        >
          2. Business Info
        </button>
        <button
          className={activeTab === 'opening_hours' ? 'tab active' : 'tab'}
          onClick={() => setActiveTab('opening_hours')}
        >
          3. Opening Hours
        </button>
        <button
          className={activeTab === 'services' ? 'tab active' : 'tab'}
          onClick={() => setActiveTab('services')}
        >
          4. Services
        </button>
        <button
          className={activeTab === 'kyc_bank' ? 'tab active' : 'tab'}
          onClick={() => setActiveTab('kyc_bank')}
        >
          5. KYC & Bank
        </button>
      </div>

      <form onSubmit={handleSubmit} className="onboarding-form">
        {/* Owner Information Tab */}
        {activeTab === 'owner' && (
          <div className="form-section">
            <h2>Owner Information</h2>
            <div className="form-grid">
              <div className="form-group">
                <label>Full Name *</label>
                <input
                  type="text"
                  name="owner_full_name"
                  value={formData.owner_full_name}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="form-group">
                <label>Mobile Number *</label>
                <input
                  type="tel"
                  name="owner_mobile_number"
                  value={formData.owner_mobile_number}
                  onChange={handleInputChange}
                  required
                  pattern="[0-9]{10}"
                />
              </div>
              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  name="owner_email_address"
                  value={formData.owner_email_address}
                  onChange={handleInputChange}
                />
              </div>
            </div>
          </div>
        )}

        {/* Business Information Tab */}
        {activeTab === 'business' && (
          <div className="form-section">
            <h2>Business Information</h2>

            {/* Basic Info */}
            <div className="form-subsection">
              <h3>Basic Information</h3>
              <div className="form-grid-2col">
                <div className="form-group">
                  <label>Garage Name *</label>
                  <input
                    type="text"
                    name="garage_name"
                    value={formData.garage_name}
                    onChange={handleInputChange}
                    required
                    placeholder="Enter garage name"
                  />
                </div>
                <div className="form-group">
                  <label>Tagline</label>
                  <input
                    type="text"
                    name="tagline"
                    value={formData.tagline}
                    onChange={handleInputChange}
                    placeholder="e.g., Your trusted bike service partner"
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows={3}
                  placeholder="Brief description about your garage"
                />
              </div>
            </div>

            {/* Address */}
            <div className="form-subsection">
              <h3>Address</h3>
              <div className="form-group">
                <label>Address Line 1 *</label>
                <input
                  type="text"
                  name="address_line1"
                  value={formData.address_line1}
                  onChange={handleInputChange}
                  required
                  placeholder="Street address"
                />
              </div>
              <div className="form-group">
                <label>Address Line 2</label>
                <input
                  type="text"
                  name="address_line2"
                  value={formData.address_line2}
                  onChange={handleInputChange}
                  placeholder="Apartment, suite, etc. (optional)"
                />
              </div>
              <div className="form-grid-3col">
                <div className="form-group">
                  <label>City *</label>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    required
                    placeholder="City"
                  />
                </div>
                <div className="form-group">
                  <label>State *</label>
                  <input
                    type="text"
                    name="state"
                    value={formData.state}
                    onChange={handleInputChange}
                    required
                    placeholder="State"
                  />
                </div>
                <div className="form-group">
                  <label>Pincode *</label>
                  <input
                    type="text"
                    name="pincode"
                    value={formData.pincode}
                    onChange={handleInputChange}
                    required
                    pattern="[1-9][0-9]{5}"
                    placeholder="e.g., 110001"
                  />
                </div>
              </div>
            </div>

            {/* Location Coordinates */}
            <div className="form-subsection">
              <h3>Location (Map Coordinates)</h3>
              <div className="form-grid-3col">
                <div className="form-group">
                  <label>Latitude</label>
                  <input
                    type="number"
                    name="latitude"
                    value={formData.latitude || ''}
                    onChange={handleInputChange}
                    step="0.0000001"
                    placeholder="e.g., 28.7041"
                  />
                </div>
                <div className="form-group">
                  <label>Longitude</label>
                  <input
                    type="number"
                    name="longitude"
                    value={formData.longitude || ''}
                    onChange={handleInputChange}
                    step="0.0000001"
                    placeholder="e.g., 77.1025"
                  />
                </div>
                <div className="form-group">
                  <label>Location Accuracy (meters)</label>
                  <input
                    type="number"
                    name="location_accuracy_m"
                    value={formData.location_accuracy_m || ''}
                    onChange={handleInputChange}
                    min="0"
                    placeholder="e.g., 10"
                  />
                </div>
              </div>
            </div>

            {/* Garage Details */}
            <div className="form-subsection">
              <h3>Garage Details</h3>
              <div className="form-grid-3col">
                <div className="form-group">
                  <label>Capacity (bikes/day) *</label>
                  <input
                    type="number"
                    name="capacity"
                    value={formData.capacity}
                    onChange={handleInputChange}
                    required
                    min="1"
                    placeholder="e.g., 10"
                  />
                </div>
                <div className="form-group">
                  <label>Experience (years) *</label>
                  <input
                    type="number"
                    name="experience_years"
                    value={formData.experience_years}
                    onChange={handleInputChange}
                    required
                    min="0"
                    max="50"
                    placeholder="e.g., 5"
                  />
                </div>
                <div className="form-group">
                  <label>Number of Mechanics *</label>
                  <input
                    type="number"
                    name="mechanics_count"
                    value={formData.mechanics_count}
                    onChange={handleInputChange}
                    required
                    min="1"
                    placeholder="e.g., 3"
                  />
                </div>
              </div>
              <div className="form-grid-2col">
                <div className="form-group">
                  <label>Vehicle Type *</label>
                  <select
                    name="vehicle_type"
                    value={formData.vehicle_type}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="petrol">Petrol</option>
                    <option value="electric">Electric</option>
                    <option value="cng">CNG</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Doorstep Service Available *</label>
                  <div className="radio-group">
                    <label className="radio-label">
                      <input
                        type="radio"
                        name="doorstep_service_available"
                        value="true"
                        checked={formData.doorstep_service_available === true}
                        onChange={(e) => setFormData(prev => ({ ...prev, doorstep_service_available: true }))}
                      />
                      <span>Yes</span>
                    </label>
                    <label className="radio-label">
                      <input
                        type="radio"
                        name="doorstep_service_available"
                        value="false"
                        checked={formData.doorstep_service_available === false}
                        onChange={(e) => setFormData(prev => ({ ...prev, doorstep_service_available: false }))}
                      />
                      <span>No</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Page 3: Opening Hours */}
        {activeTab === 'opening_hours' && (
          <div className="form-section">
            <h2>Opening Hours</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
              Set your garage's operating hours for each day of the week
            </p>
            <div className="opening-hours-grid">
              {Object.keys(openingHours).map(day => (
                <div key={day} className="day-row">
                  <label className="day-checkbox">
                    <input
                      type="checkbox"
                      checked={openingHours[day].isOpen}
                      onChange={(e) => handleOpeningHoursChange(day, 'isOpen', e.target.checked)}
                    />
                    <span>{day}</span>
                  </label>
                  {openingHours[day].isOpen && (
                    <>
                      <input
                        type="time"
                        value={openingHours[day].openTime}
                        onChange={(e) => handleOpeningHoursChange(day, 'openTime', e.target.value)}
                      />
                      <span>to</span>
                      <input
                        type="time"
                        value={openingHours[day].closeTime}
                        onChange={(e) => handleOpeningHoursChange(day, 'closeTime', e.target.value)}
                      />
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Page 4: Services */}
        {activeTab === 'services' && (
          <div className="form-section">
            <h2>Services & Pricing</h2>

            {/* Services organized by category */}
            {serviceCategories.length > 0 ? (
              serviceCategories.map(category => {
                const categoryServices = servicesPricing.filter(
                  service => service.categoryId === category.id
                )

                if (categoryServices.length === 0) return null

                return (
                  <div key={category.id} className="subsection">
                    <h3>{category.name}</h3>
                    <div className="services-pricing">
                      {categoryServices.map(service => (
                        <div key={service.serviceId} className="price-row">
                          <span className="service-name">{service.serviceName}</span>
                          <input
                            type="number"
                            value={service.price}
                            onChange={(e) => handleServicePriceChange(service.serviceId, e.target.value)}
                            placeholder="Price"
                            min="0"
                            step="10"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })
            ) : (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>
                Loading services from database...
              </p>
            )}

            {/* Supported Brands */}
            <div className="subsection">
              <h3>Supported Brands</h3>
              <div className="tags-input">
                <div className="tags-list">
                  {supportedBrands.map((brandId, index) => {
                    const brand = availableBrands.find(b => b.id === brandId)
                    return (
                      <span key={index} className="tag">
                        {brand?.name || 'Unknown Brand'}
                        <button type="button" onClick={() => removeBrand(brandId)}>×</button>
                      </span>
                    )
                  })}
                </div>
                <div className="add-tag">
                  {availableBrands.length > 0 ? (
                    <>
                      <input
                        type="text"
                        value={brandSearchTerm}
                        onChange={(e) => setBrandSearchTerm(e.target.value)}
                        placeholder="Search brands..."
                        className="search-input"
                      />
                      <select
                        value={newBrand}
                        onChange={(e) => setNewBrand(e.target.value)}
                        className="brand-select"
                        size="5"
                      >
                        <option value="">-- Select a brand --</option>
                        {availableBrands
                          .filter(b =>
                            !supportedBrands.includes(b.id) &&
                            b.name.toLowerCase().includes(brandSearchTerm.toLowerCase())
                          )
                          .map(brand => (
                            <option key={brand.id} value={brand.id}>{brand.name}</option>
                          ))}
                      </select>
                      <button type="button" onClick={addBrand} disabled={!newBrand}>Add Brand</button>
                    </>
                  ) : (
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                      Loading brands from database...
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Specializations */}
            <div className="subsection">
              <h3>Specializations</h3>
              <div className="tags-input">
                <div className="tags-list">
                  {specializations.map((specId, index) => {
                    const spec = availableSpecializations.find(s => s.id === specId)
                    return (
                      <span key={index} className="tag">
                        {spec?.name || 'Unknown Specialization'}
                        <button type="button" onClick={() => removeSpecialization(specId)}>×</button>
                      </span>
                    )
                  })}
                </div>
                <div className="add-tag">
                  {availableSpecializations.length > 0 ? (
                    <>
                      <input
                        type="text"
                        value={specSearchTerm}
                        onChange={(e) => setSpecSearchTerm(e.target.value)}
                        placeholder="Search specializations..."
                        className="search-input"
                      />
                      <select
                        value={newSpecialization}
                        onChange={(e) => setNewSpecialization(e.target.value)}
                        className="spec-select"
                        size="5"
                      >
                        <option value="">-- Select a specialization --</option>
                        {availableSpecializations
                          .filter(s =>
                            !specializations.includes(s.id) &&
                            s.name.toLowerCase().includes(specSearchTerm.toLowerCase())
                          )
                          .map(spec => (
                            <option key={spec.id} value={spec.id}>{spec.name}</option>
                          ))}
                      </select>
                      <button type="button" onClick={addSpecialization} disabled={!newSpecialization}>Add Specialization</button>
                    </>
                  ) : (
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                      Loading specializations from database...
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Page 5: KYC & Bank Details Combined */}
        {activeTab === 'kyc_bank' && (
          <div className="form-section">
            <h2>KYC & Bank Details</h2>

            {/* KYC Documents */}
            <div className="form-subsection">
              <h3>KYC Documents</h3>
              <div className="form-group full-width">
                <label>Business License No.</label>
                <input
                  type="text"
                  name="business_license_no"
                  value={formData.business_license_no}
                  onChange={handleInputChange}
                  placeholder="Enter business license number"
                />
              </div>
              <div className="form-group full-width">
                <label>Business License Document</label>
                <div className="file-upload-wrapper">
                  <input
                    type="file"
                    id="business_license_upload"
                    accept="image/*,.pdf"
                    onChange={(e) => handleFileUpload(e, 'business_license_url')}
                    disabled={uploadingFiles.business_license_url}
                    style={{ display: 'none' }}
                  />
                  <label htmlFor="business_license_upload" className="file-upload-button">
                    {uploadingFiles.business_license_url ? 'Uploading...' : 'Choose File'}
                  </label>
                  {formData.business_license_url && (
                    <span className="file-upload-success">✓ Uploaded</span>
                  )}
                </div>
              </div>

              <div className="form-grid-3col">
                <div className="form-group">
                  <label>Shop Photo 1</label>
                  <div className="file-upload-wrapper">
                    <input
                      type="file"
                      id="shop_photo1_upload"
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e, 'shop_photo1')}
                      disabled={uploadingFiles.shop_photo1}
                      style={{ display: 'none' }}
                    />
                    <label htmlFor="shop_photo1_upload" className="file-upload-button">
                      {uploadingFiles.shop_photo1 ? 'Uploading...' : 'Choose Photo'}
                    </label>
                    {formData.shop_photo1 && (
                      <span className="file-upload-success">✓ Uploaded</span>
                    )}
                  </div>
                  {formData.shop_photo1 && (
                    <img src={formData.shop_photo1} alt="Shop 1" className="preview-image" />
                  )}
                </div>

                <div className="form-group">
                  <label>Shop Photo 2</label>
                  <div className="file-upload-wrapper">
                    <input
                      type="file"
                      id="shop_photo2_upload"
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e, 'shop_photo2')}
                      disabled={uploadingFiles.shop_photo2}
                      style={{ display: 'none' }}
                    />
                    <label htmlFor="shop_photo2_upload" className="file-upload-button">
                      {uploadingFiles.shop_photo2 ? 'Uploading...' : 'Choose Photo'}
                    </label>
                    {formData.shop_photo2 && (
                      <span className="file-upload-success">✓ Uploaded</span>
                    )}
                  </div>
                  {formData.shop_photo2 && (
                    <img src={formData.shop_photo2} alt="Shop 2" className="preview-image" />
                  )}
                </div>

                <div className="form-group">
                  <label>Shop Photo 3</label>
                  <div className="file-upload-wrapper">
                    <input
                      type="file"
                      id="shop_photo3_upload"
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e, 'shop_photo3')}
                      disabled={uploadingFiles.shop_photo3}
                      style={{ display: 'none' }}
                    />
                    <label htmlFor="shop_photo3_upload" className="file-upload-button">
                      {uploadingFiles.shop_photo3 ? 'Uploading...' : 'Choose Photo'}
                    </label>
                    {formData.shop_photo3 && (
                      <span className="file-upload-success">✓ Uploaded</span>
                    )}
                  </div>
                  {formData.shop_photo3 && (
                    <img src={formData.shop_photo3} alt="Shop 3" className="preview-image" />
                  )}
                </div>
              </div>
            </div>

            {/* Bank Details */}
            <div className="form-subsection">
              <h3>Bank Details</h3>
              <div className="form-grid-2col">
                <div className="form-group">
                  <label>Account Holder Name</label>
                  <input
                    type="text"
                    name="bank_account_holder_name"
                    value={formData.bank_account_holder_name}
                    onChange={handleInputChange}
                    placeholder="Enter account holder name"
                  />
                </div>
                <div className="form-group">
                  <label>Account Number</label>
                  <input
                    type="text"
                    name="bank_account_number"
                    value={formData.bank_account_number}
                    onChange={handleInputChange}
                    placeholder="Enter account number"
                  />
                </div>
                <div className="form-group">
                  <label>IFSC Code</label>
                  <input
                    type="text"
                    name="bank_ifsc_code"
                    value={formData.bank_ifsc_code}
                    onChange={handleInputChange}
                    pattern="[A-Z]{4}0[A-Z0-9]{6}"
                    placeholder="e.g., HDFC0001234"
                  />
                </div>
                <div className="form-group">
                  <label>Branch Name</label>
                  <input
                    type="text"
                    name="bank_branch_name"
                    value={formData.bank_branch_name}
                    onChange={handleInputChange}
                    placeholder="Enter branch name"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Form Actions */}
        <div className="form-actions">
          {activeTab !== 'owner' && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={goToPreviousTab}
              disabled={loading}
            >
              ← Previous
            </button>
          )}

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/admin')}
            disabled={loading}
          >
            Cancel
          </button>

          {activeTab !== 'kyc_bank' ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={goToNextTab}
              disabled={loading}
            >
              Next →
            </button>
          ) : (
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? 'Submitting...' : 'Submit Application'}
            </button>
          )}
        </div>
      </form>
    </div>
  )
}
