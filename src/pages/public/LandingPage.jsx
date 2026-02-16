import { useState } from 'react'
import '../../App.css'
import { supabase, isSupabaseConfigured } from '../../supabase'
import { saveBookingToSheet } from '../../sheetdb'

const services = [
  { id: 'general', name: 'General Service', icon: '🔧', desc: 'Oil change, filter cleaning & checkup', price: 499 },
  { id: 'tyre', name: 'Tyre Service', icon: '🛞', desc: 'Puncture repair & replacement', price: 199 },
  { id: 'battery', name: 'Battery Service', icon: '🔋', desc: 'Battery check & replacement', price: 299 },
  { id: 'brake', name: 'Brake Service', icon: '🛑', desc: 'Brake pad & fluid service', price: 199 },
  { id: 'engine', name: 'Engine Repair', icon: '⚙️', desc: 'Engine tuning & repair', price: 999 },
  { id: 'wash', name: 'Wash & Clean', icon: '🚿', desc: 'Complete wash & polish', price: 149 },
]

function App() {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    vehicleType: '',
    brand: '',
    model: '',
    regNumber: '',
    serviceDate: '',
    selectedServices: [],
    address: '',
    pickupTime: '',
    customProblem: '',
    notes: ''
  })
  const [submitted, setSubmitted] = useState(false)
  const [bookingId, setBookingId] = useState('')
  const [loading, setLoading] = useState(false)
  const [showBill, setShowBill] = useState(false)
  const [openFAQ, setOpenFAQ] = useState(null)
  const [showAllFAQs, setShowAllFAQs] = useState(false)

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleServiceToggle = (serviceId) => {
    setFormData(prev => ({
      ...prev,
      selectedServices: prev.selectedServices.includes(serviceId)
        ? prev.selectedServices.filter(id => id !== serviceId)
        : [...prev.selectedServices, serviceId]
    }))
  }

  const getTotalPrice = () => {
    return formData.selectedServices.reduce((total, id) => {
      const service = services.find(s => s.id === id)
      return total + (service?.price || 0)
    }, 0)
  }

  const getSelectedServices = () => {
    const regularServices = formData.selectedServices.map(id => services.find(s => s.id === id)).filter(Boolean)

    // Add custom "Others" service if selected
    if (formData.selectedServices.includes('others')) {
      regularServices.push({
        id: 'others',
        name: 'Others',
        price: 0,
        customProblem: formData.customProblem
      })
    }

    return regularServices
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)

    const id = 'BK' + Date.now().toString(36).toUpperCase()
    const timestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })

    const bookingData = {
      booking_id: id,
      timestamp: timestamp,
      name: formData.name,
      phone: formData.phone,
      vehicle_type: formData.vehicleType,
      brand: formData.brand,
      model: formData.model,
      reg_number: formData.regNumber,
      services: formData.selectedServices.join(', '),
      total_price: getTotalPrice(),
      service_date: formData.serviceDate,
      pickup_time: formData.pickupTime,
      address: formData.address,
      notes: formData.notes,
      status: 'pending'
    }

    // Save to SheetDB (Google Sheets)
    try {
      const result = await saveBookingToSheet(bookingData)
      if (result.success) {
        console.log('Booking saved to Google Sheets successfully!')
      } else {
        console.error('Failed to save to Google Sheets:', result.error)
      }
    } catch (err) {
      console.error('SheetDB error:', err)
    }

    // Save to Supabase if configured (optional backup)
    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase.from('bookings').insert({
          booking_id: id,
          name: formData.name,
          phone: formData.phone,
          vehicle_type: formData.vehicleType,
          brand: formData.brand,
          model: formData.model,
          reg_number: formData.regNumber,
          services: formData.selectedServices,
          total_price: getTotalPrice(),
          address: formData.address,
          service_date: formData.serviceDate,
          pickup_time: formData.pickupTime,
          notes: formData.notes,
          status: 'pending'
        })
        if (error) console.error('Supabase error:', error)
      } catch (err) {
        console.error('Failed to save:', err)
      }
    }

    setBookingId(id)
    setSubmitted(true)
    setLoading(false)
  }

  const resetForm = () => {
    setFormData({
      name: '', phone: '', vehicleType: '', brand: '', model: '',
      regNumber: '', serviceDate: '', selectedServices: [], address: '', pickupTime: '', notes: ''
    })
    setSubmitted(false)
    setBookingId('')
    setShowBill(false)
  }

  const printBill = () => {
    window.print()
  }

  const shareWhatsApp = () => {
    const selectedSvcs = getSelectedServices()
    const servicesList = selectedSvcs.map(s => {
      if (s.id === 'others') {
        return `- ${s.name}: ${s.customProblem}`
      }
      return `- ${s.name}: ₹${s.price}`
    }).join('\n')
    const message = `*NatBolt Service Booking*

Booking ID: ${bookingId}

*Customer:* ${formData.name}
*Phone:* ${formData.phone}

*Vehicle:* ${formData.brand} ${formData.model}
*Reg No:* ${formData.regNumber}

*Services:*
${servicesList}

*Total:* ₹${getTotalPrice()}

*Pickup:* ${formData.serviceDate} (${formData.pickupTime})
*Address:* ${formData.address}

Thank you for choosing NatBolt!`

    const url = `https://wa.me/?text=${encodeURIComponent(message)}`
    window.open(url, '_blank')
  }

  return (
    <>
      {/* Navigation */}
      <nav className="navbar">
        <div className="container">
          <div className="logo">
            <img src="/icon_orange.png" alt="NatBolt" className="logo-icon" />
            <span className="logo-text">NatBolt</span>
          </div>
          <ul className="nav-links">
            <li><a href="#hero">Home</a></li>
            <li><a href="#how-it-works">How It Works</a></li>
            <li><a href="#booking">Book Now</a></li>
          </ul>
        </div>
      </nav>

      {/* Hero */}
      <section id="hero" className="hero">
        <div className="container">
          <div className="hero-content">
            <h1>Two Wheeler Service in Hyderabad | Bike & Scooter Repair</h1>
            <p>Professional two wheeler service in Hyderabad with free pickup & drop. General service starting from ₹499. Serving 50+ areas across Hyderabad and Secunderabad.</p>
            <a href="#booking" className="btn btn-primary">Book Service Now</a>
          </div>
        </div>
      </section>

      {/* Trust Signals / Stats */}
      <section className="stats">
        <div className="container">
          <div className="stats-grid">
            <div className="stat-item">
              <div className="stat-number">₹499</div>
              <div className="stat-label">Starting Price</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">Same Day</div>
              <div className="stat-label">Service Available</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">50+</div>
              <div className="stat-label">Areas in Hyderabad</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">Free</div>
              <div className="stat-label">Pickup & Drop</div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="how-it-works">
        <div className="container">
          <h2>How Our Two Wheeler Service Works</h2>
          <div className="steps">
            <div className="step">
              <div className="step-number">1</div>
              <h3>Book Online</h3>
              <p>Choose your service</p>
            </div>
            <div className="step-arrow">→</div>
            <div className="step">
              <div className="step-number">2</div>
              <h3>We Pickup</h3>
              <p>From your location</p>
            </div>
            <div className="step-arrow">→</div>
            <div className="step">
              <div className="step-number">3</div>
              <h3>Service Done</h3>
              <p>At trusted garage</p>
            </div>
            <div className="step-arrow">→</div>
            <div className="step">
              <div className="step-number">4</div>
              <h3>We Deliver</h3>
              <p>Back to you</p>
            </div>
          </div>
        </div>
      </section>

      {/* Booking Form */}
      <section id="booking" className="booking">
        <div className="container">
          <h2>Book Two Wheeler Service in Hyderabad</h2>
          <p className="section-subtitle">Schedule your bike or scooter service with free pickup & drop</p>

          {submitted ? (
            <div className="booking-form">
              {showBill ? (
                <div className="bill" id="bill">
                  <div className="bill-header">
                    <h2>NatBolt</h2>
                    <p>Service Estimate</p>
                  </div>
                  <div className="bill-info">
                    <div className="bill-row">
                      <span>Booking ID:</span>
                      <strong>{bookingId}</strong>
                    </div>
                    <div className="bill-row">
                      <span>Date:</span>
                      <span>{new Date().toLocaleDateString()}</span>
                    </div>
                  </div>
                  <hr />
                  <div className="bill-section">
                    <h4>Customer Details</h4>
                    <p><strong>{formData.name}</strong></p>
                    <p>{formData.phone}</p>
                    <p>{formData.address}</p>
                  </div>
                  <div className="bill-section">
                    <h4>Vehicle</h4>
                    <p>{formData.brand} {formData.model} ({formData.vehicleType})</p>
                    <p>Reg: {formData.regNumber}</p>
                  </div>
                  <div className="bill-section">
                    <h4>Services</h4>
                    <table className="bill-table">
                      <thead>
                        <tr>
                          <th>Service</th>
                          <th>Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {getSelectedServices().map(svc => (
                          <tr key={svc.id}>
                            <td>
                              {svc.name}
                              {svc.id === 'others' && svc.customProblem && (
                                <div style={{fontSize: '0.9em', color: '#666', marginTop: '4px'}}>
                                  {svc.customProblem}
                                </div>
                              )}
                            </td>
                            <td>{svc.id === 'others' ? 'Quote on request' : `₹${svc.price}`}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr>
                          <td><strong>Total</strong></td>
                          <td><strong>₹{getTotalPrice()}</strong></td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                  <div className="bill-section">
                    <h4>Pickup Schedule</h4>
                    <p>{formData.serviceDate} | {formData.pickupTime}</p>
                  </div>
                  {formData.notes && (
                    <div className="bill-section">
                      <h4>Notes</h4>
                      <p>{formData.notes}</p>
                    </div>
                  )}
                  <div className="bill-footer">
                    <p>Thank you for choosing NatBolt!</p>
                    <p>For queries: +91 9738007523</p>
                  </div>
                  <div className="bill-actions no-print">
                    <button className="btn btn-secondary" onClick={printBill}>Print</button>
                    <button className="btn btn-success" onClick={shareWhatsApp}>Share WhatsApp</button>
                    <button className="btn btn-primary" onClick={() => setShowBill(false)}>Back</button>
                  </div>
                </div>
              ) : (
                <div className="success-message">
                  <div className="success-icon">✅</div>
                  <h3>Booking Confirmed!</h3>
                  <p>Your booking has been received. We will contact you shortly.</p>
                  <div className="booking-id">Booking ID: {bookingId}</div>
                  <p><strong>Total:</strong> ₹{getTotalPrice()}</p>
                  <div className="success-actions">
                    <button className="btn btn-secondary" onClick={() => setShowBill(true)}>View Bill</button>
                    <button className="btn btn-success" onClick={shareWhatsApp}>Share WhatsApp</button>
                  </div>
                  <button className="btn btn-primary" onClick={resetForm} style={{ marginTop: '16px' }}>Book Another Service</button>
                </div>
              )}
            </div>
          ) : (
            <form className="booking-form" onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label>Full Name *</label>
                  <input type="text" name="name" value={formData.name} onChange={handleChange} required placeholder="Enter your name" />
                </div>
                <div className="form-group">
                  <label>Phone Number *</label>
                  <input type="tel" name="phone" value={formData.phone} onChange={handleChange} required placeholder="Enter phone number" />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Vehicle Type *</label>
                  <select name="vehicleType" value={formData.vehicleType} onChange={handleChange} required>
                    <option value="">Select vehicle type</option>
                    <option value="bike">Bike</option>
                    <option value="scooter">Scooter</option>
                    <option value="electric">Electric Two Wheeler</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Brand *</label>
                  <input type="text" name="brand" value={formData.brand} onChange={handleChange} required placeholder="e.g., Honda, TVS" />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Model *</label>
                  <input type="text" name="model" value={formData.model} onChange={handleChange} required placeholder="e.g., Activa, Apache" />
                </div>
                <div className="form-group">
                  <label>Registration Number *</label>
                  <input type="text" name="regNumber" value={formData.regNumber} onChange={handleChange} required placeholder="TS 01 AB 1234" />
                </div>
              </div>

              <div className="form-group">
                <label>Select Services *</label>
                <div className="services-checkbox">
                  {services.map(service => (
                    <label key={service.id} className="checkbox-item">
                      <input
                        type="checkbox"
                        checked={formData.selectedServices.includes(service.id)}
                        onChange={() => handleServiceToggle(service.id)}
                      />
                      <span>{service.name}</span>
                    </label>
                  ))}
                  <label className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={formData.selectedServices.includes('others')}
                      onChange={() => handleServiceToggle('others')}
                    />
                    <span>Others</span>
                  </label>
                </div>
                {formData.selectedServices.includes('others') && (
                  <div className="form-group" style={{marginTop: '10px'}}>
                    <label>Describe your problem *</label>
                    <textarea
                      name="customProblem"
                      value={formData.customProblem}
                      onChange={handleChange}
                      placeholder="Please describe the specific problem or service you need"
                      required
                    />
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>Pickup Address *</label>
                <textarea name="address" value={formData.address} onChange={handleChange} required placeholder="Enter complete address for pickup" />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Preferred Date *</label>
                  <input type="date" name="serviceDate" value={formData.serviceDate} onChange={handleChange} required />
                </div>
                <div className="form-group">
                  <label>Pickup Time *</label>
                  <select name="pickupTime" value={formData.pickupTime} onChange={handleChange} required>
                    <option value="">Select time slot</option>
                    <option value="9-11 AM">9:00 AM - 11:00 AM</option>
                    <option value="11-1 PM">11:00 AM - 1:00 PM</option>
                    <option value="2-4 PM">2:00 PM - 4:00 PM</option>
                    <option value="4-6 PM">4:00 PM - 6:00 PM</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Additional Notes</label>
                <textarea name="notes" value={formData.notes} onChange={handleChange} placeholder="Any specific issues?" />
              </div>

              {formData.selectedServices.length > 0 && (
                <p style={{ textAlign: 'right', fontWeight: 600, color: 'var(--primary)' }}>
                  Estimated Total: ₹{getTotalPrice()}
                </p>
              )}

              <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
                {loading ? 'Booking...' : 'Book Service'}
              </button>
            </form>
          )}
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="faq">
        <div className="container">
          <h2>Frequently Asked Questions About Two Wheeler Service in Hyderabad</h2>
          <p className="section-subtitle">Common questions about NatBolt bike and scooter service</p>

          <div className="faq-list">
            <div className={`faq-item ${openFAQ === 0 ? 'active' : ''}`} onClick={() => setOpenFAQ(openFAQ === 0 ? null : 0)}>
              <div className="faq-question">
                <h3>What areas in Hyderabad do you cover for two wheeler service?</h3>
                <span className="faq-icon">{openFAQ === 0 ? '−' : '+'}</span>
              </div>
              {openFAQ === 0 && (
                <div className="faq-answer">
                  <p>We provide bike and scooter service across all areas of Hyderabad and Secunderabad including Madhapur, Gachibowli, Kondapur, Hitech City, Banjara Hills, Jubilee Hills, Kukatpally, Miyapur, Ameerpet, Begumpet, Dilsukhnagar, LB Nagar, Uppal, and 50+ more localities across Telangana with free pickup & drop.</p>
                </div>
              )}
            </div>

            <div className={`faq-item ${openFAQ === 1 ? 'active' : ''}`} onClick={() => setOpenFAQ(openFAQ === 1 ? null : 1)}>
              <div className="faq-question">
                <h3>How much does bike service cost in Hyderabad?</h3>
                <span className="faq-icon">{openFAQ === 1 ? '−' : '+'}</span>
              </div>
              {openFAQ === 1 && (
                <div className="faq-answer">
                  <p>General two wheeler service starts from ₹499 which includes engine oil change, filter cleaning, chain lubrication, brake adjustment, and complete vehicle inspection. Final pricing depends on your bike model, service type, and any additional repairs needed.</p>
                </div>
              )}
            </div>

            {showAllFAQs && (
              <>
                <div className={`faq-item ${openFAQ === 2 ? 'active' : ''}`} onClick={() => setOpenFAQ(openFAQ === 2 ? null : 2)}>
                  <div className="faq-question">
                    <h3>Is pickup and drop service really free?</h3>
                    <span className="faq-icon">{openFAQ === 2 ? '−' : '+'}</span>
                  </div>
                  {openFAQ === 2 && (
                    <div className="faq-answer">
                      <p>Yes! We provide completely free pickup and drop service for all two wheeler servicing and repairs across Hyderabad and Secunderabad. Just book your service online and we'll handle the rest.</p>
                    </div>
                  )}
                </div>

                <div className={`faq-item ${openFAQ === 3 ? 'active' : ''}`} onClick={() => setOpenFAQ(openFAQ === 3 ? null : 3)}>
                  <div className="faq-question">
                    <h3>How long does a bike service take?</h3>
                    <span className="faq-icon">{openFAQ === 3 ? '−' : '+'}</span>
                  </div>
                  {openFAQ === 3 && (
                    <div className="faq-answer">
                      <p>Standard general service takes 2-3 hours. We pick up your two wheeler from your location in Hyderabad, complete the service at our trusted garage, and deliver it back the same day or next day based on your preferred time slot.</p>
                    </div>
                  )}
                </div>

                <div className={`faq-item ${openFAQ === 4 ? 'active' : ''}`} onClick={() => setOpenFAQ(openFAQ === 4 ? null : 4)}>
                  <div className="faq-question">
                    <h3>Which bike and scooter brands do you service?</h3>
                    <span className="faq-icon">{openFAQ === 4 ? '−' : '+'}</span>
                  </div>
                  {openFAQ === 4 && (
                    <div className="faq-answer">
                      <p>We service all major two wheeler brands including Honda, Hero, Bajaj, TVS, Royal Enfield, Suzuki, Yamaha, KTM, Kawasaki, Aprilia, Vespa, and all electric scooter brands like Ather, Ola Electric, Simple, and more in Hyderabad.</p>
                    </div>
                  )}
                </div>

                <div className={`faq-item ${openFAQ === 5 ? 'active' : ''}`} onClick={() => setOpenFAQ(openFAQ === 5 ? null : 5)}>
                  <div className="faq-question">
                    <h3>Do you service electric scooters and bikes in Hyderabad?</h3>
                    <span className="faq-icon">{openFAQ === 5 ? '−' : '+'}</span>
                  </div>
                  {openFAQ === 5 && (
                    <div className="faq-answer">
                      <p>Yes! We specialize in electric two wheeler service including battery diagnostics, motor servicing, charging system checks, controller diagnostics, and software updates for all EV brands across Hyderabad.</p>
                    </div>
                  )}
                </div>

                <div className={`faq-item ${openFAQ === 6 ? 'active' : ''}`} onClick={() => setOpenFAQ(openFAQ === 6 ? null : 6)}>
                  <div className="faq-question">
                    <h3>How do I book a two wheeler service?</h3>
                    <span className="faq-icon">{openFAQ === 6 ? '−' : '+'}</span>
                  </div>
                  {openFAQ === 6 && (
                    <div className="faq-answer">
                      <p>You can book by calling us at 9738007523 or filling the booking form on our website. Select your service type, vehicle details, and choose a convenient pickup time. Our team will handle everything from pickup to delivery in Hyderabad.</p>
                    </div>
                  )}
                </div>

                <div className={`faq-item ${openFAQ === 7 ? 'active' : ''}`} onClick={() => setOpenFAQ(openFAQ === 7 ? null : 7)}>
                  <div className="faq-question">
                    <h3>Do you use genuine spare parts?</h3>
                    <span className="faq-icon">{openFAQ === 7 ? '−' : '+'}</span>
                  </div>
                  {openFAQ === 7 && (
                    <div className="faq-answer">
                      <p>Yes, we use only genuine manufacturer-approved spare parts for all two wheeler repairs and replacements. We provide warranty on parts and service to ensure quality and reliability.</p>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          <div style={{ textAlign: 'center', marginTop: 'var(--space-lg)' }}>
            <button
              className="btn btn-secondary"
              onClick={() => setShowAllFAQs(!showAllFAQs)}
            >
              {showAllFAQs ? 'View Less' : 'View More Questions'}
            </button>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section className="about">
        <div className="container">
          <div className="about-grid">
            <div>
              <h2>About NatBolt - Your Trusted Two Wheeler Service Partner in Hyderabad</h2>
              <p className="about-intro">
                NatBolt is Hyderabad's most convenient two wheeler service provider. We specialize in bike service, scooter service, and electric two wheeler maintenance across all areas of Hyderabad and Secunderabad with free pickup & drop.
              </p>
              <p className="about-intro">
                Our two wheeler service in Hyderabad combines professional expertise with the convenience of free pickup and drop. Whether you need routine maintenance, emergency repairs, or specialized electric vehicle servicing, our network of trusted garages ensures your bike or scooter receives the best care.
              </p>
              <p className="about-intro">
                We understand the importance of keeping your two wheeler in top condition. That's why we offer transparent pricing starting from just ₹499, same-day service availability, and coverage across 50+ areas in Hyderabad including Madhapur, Gachibowli, Kukatpally, Banjara Hills, Dilsukhnagar, and more.
              </p>
            </div>
            <div className="about-cards">
              <div className="about-card">
                <h3>✓ Free Pickup & Drop</h3>
                <p>We collect your two wheeler from your location and deliver it back after service</p>
              </div>
              <div className="about-card">
                <h3>✓ Trusted Garages</h3>
                <p>All servicing done at verified, professional two wheeler service centers</p>
              </div>
              <div className="about-card">
                <h3>✓ Transparent Pricing</h3>
                <p>No hidden charges. You approve all costs before work begins</p>
              </div>
              <div className="about-card">
                <h3>✓ All Brands Covered</h3>
                <p>Honda, Hero, TVS, Royal Enfield, Yamaha, Suzuki, and all EV brands</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* WhatsApp Floating Button */}
      <a
        href="https://wa.me/919738007523"
        className="whatsapp-float"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contact us on WhatsApp"
      >
        <svg viewBox="0 0 448 512" xmlns="http://www.w3.org/2000/svg">
          <path fill="#fff" d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z"/>
        </svg>
      </a>

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <div className="footer-content">
            <div className="footer-brand">
              <div className="logo">
                <img src="/icon_orange.png" alt="NatBolt" className="logo-icon" />
                <span className="logo-text">NatBolt</span>
              </div>
              <div className="footer-social">
                <p className="social-heading">Follow us on:</p>
                <div className="social-links">
                  <a href="https://www.facebook.com/profile.php?id=61585413675537" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
                    <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                    </svg>
                  </a>
                  <a href="https://www.linkedin.com/company/natbolt/?viewAsMember=true" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
                    <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
                      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                    </svg>
                  </a>
                  <a href="https://www.youtube.com/@natbolt_app" target="_blank" rel="noopener noreferrer" aria-label="YouTube">
                    <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                    </svg>
                  </a>
                  <a href="https://www.instagram.com/natbolt_app/" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                    <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
                      <path d="M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678c-3.405 0-6.162 2.76-6.162 6.162 0 3.405 2.76 6.162 6.162 6.162 3.405 0 6.162-2.76 6.162-6.162 0-3.405-2.76-6.162-6.162-6.162zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405c0 .795-.646 1.44-1.44 1.44-.795 0-1.44-.646-1.44-1.44 0-.794.646-1.439 1.44-1.439.793-.001 1.44.645 1.44 1.439z"/>
                    </svg>
                  </a>
                </div>
              </div>
            </div>
            <div className="footer-links">
              <p>📞 +91 9738007523</p>
              <p>📧 hello@natbolt.com</p>
            </div>
          </div>

          {/* Service Areas in Footer */}
          <div className="footer-areas">
            <h3>Areas We Serve in Hyderabad & Secunderabad</h3>
            <div className="footer-areas-grid">
              <div className="footer-area-column">
                <h4>West Hyderabad</h4>
                <ul>
                  <li>Madhapur</li>
                  <li>Gachibowli</li>
                  <li>Kondapur</li>
                  <li>Hitech City</li>
                  <li>Kukatpally</li>
                  <li>Miyapur</li>
                  <li>KPHB</li>
                  <li>Manikonda</li>
                  <li>Hafeezpet</li>
                  <li>Chandanagar</li>
                </ul>
              </div>
              <div className="footer-area-column">
                <h4>Central & North</h4>
                <ul>
                  <li>Ameerpet</li>
                  <li>Begumpet</li>
                  <li>Panjagutta</li>
                  <li>Somajiguda</li>
                  <li>Secunderabad</li>
                  <li>Trimulgherry</li>
                  <li>Alwal</li>
                  <li>Paradise</li>
                  <li>Sainikpuri</li>
                  <li>AS Rao Nagar</li>
                </ul>
              </div>
              <div className="footer-area-column">
                <h4>South Hyderabad</h4>
                <ul>
                  <li>Banjara Hills</li>
                  <li>Jubilee Hills</li>
                  <li>Film Nagar</li>
                  <li>Mehdipatnam</li>
                  <li>Tolichowki</li>
                  <li>Attapur</li>
                  <li>Financial District</li>
                  <li>Gowlidoddy</li>
                  <li>Langar Houz</li>
                  <li>Rajendranagar</li>
                </ul>
              </div>
              <div className="footer-area-column">
                <h4>East & South-East</h4>
                <ul>
                  <li>Dilsukhnagar</li>
                  <li>LB Nagar</li>
                  <li>Uppal</li>
                  <li>Habsiguda</li>
                  <li>Nacharam</li>
                  <li>ECIL</li>
                  <li>Tarnaka</li>
                  <li>Kothapet</li>
                  <li>Nagole</li>
                  <li>Vanasthalipuram</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="footer-bottom">
            <p>© 2025 NatBolt. Hyderabad, India.</p>
          </div>
        </div>
      </footer>
    </>
  )
}

export default App
