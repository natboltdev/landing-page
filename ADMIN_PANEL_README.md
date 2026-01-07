# NatBolt Admin Panel

Admin panel built into the landing-page repository for managing garage applications and bookings.

---

## ✅ What's Implemented

### Phase 1: Garage Onboarding (Complete)

✅ **Authentication**
- Email/password login via Supabase Auth
- Protected admin routes
- Role-based access (admin, super_admin, viewer)

✅ **Garage Approvals Page**
- List all applications (pending/approved/rejected/all)
- Filter by status
- View application details in modal
- Approve applications (atomic - creates all tables)
- Reject applications with reason
- 40+ fields organized in 5 tabs:
  1. Owner Info
  2. Business Details
  3. Services & Pricing
  4. KYC Documents
  5. Bank Details

✅ **Dashboard**
- Quick stats cards
- Quick actions
- Navigation to all sections

✅ **Admin Layout**
- Sidebar navigation
- Header with user info
- Responsive design
- Matches current App.css styling

---

## 📋 Database Tables (from natbolt_optimized_schema.sql)

### Phase 1 Tables (Garage Onboarding)
- ✅ `admin_users` - Admin authentication
- ✅ `unified_garage_applications` - Staging table (40 columns)
- ✅ `garage_owner_users` - Created on approval
- ✅ `garages` - Main garage data
- ✅ `garage_kyc` - KYC documents (hashed)
- ✅ `garage_bank_accounts` - Bank details (encrypted)
- ✅ `garage_opening_hours` - Normalized hours
- ✅ `garage_services` - Normalized services
- ✅ `garage_brands` - Normalized brands
- ✅ `garage_specializations` - Normalized specializations
- ✅ `service_catalog` - Reference data

### Phase 2 Tables (Landing Page Bookings - Later)
- ⏭️ `customers`
- ⏭️ `vehicles`
- ⏭️ `bookings`
- ⏭️ `booking_status_history`
- ⏭️ `daily_analytics`

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

Dependencies installed:
- ✅ react-router-dom (v7.1.1)
- ✅ @supabase/supabase-js (v2.84.0)

### 2. Configure Environment
File: `.env.local`
```env
VITE_SUPABASE_URL=https://onlcyiigkudpehnfmysl.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_9EePbWuCFK_b8upStHj5gg_T50DPWky
```

### 3. Setup Database
Follow the detailed [SETUP_GUIDE.md](./SETUP_GUIDE.md)

Quick steps:
1. Run `natbolt_optimized_schema.sql` in Supabase
2. Create first admin user in Supabase Auth
3. Link auth user to `admin_users` table
4. Update RLS policies

### 4. Run Development Server
```bash
npm run dev
```

### 5. Access Admin Panel
- Login: http://localhost:5173/admin/login
- Dashboard: http://localhost:5173/admin
- Garage Approvals: http://localhost:5173/admin/garage-approvals

---

## 📂 File Structure

```
landing-page/
├── src/
│   ├── pages/
│   │   ├── public/
│   │   │   └── LandingPage.jsx          # Original booking form
│   │   └── admin/
│   │       ├── Login.jsx                # Admin login page
│   │       ├── Login.css
│   │       ├── Dashboard.jsx            # Admin dashboard
│   │       ├── Dashboard.css
│   │       ├── GarageApprovals.jsx      # Main approvals page
│   │       └── GarageApprovals.css
│   │
│   ├── components/
│   │   ├── admin/
│   │   │   ├── AdminLayout.jsx          # Layout wrapper
│   │   │   ├── AdminLayout.css
│   │   │   ├── Sidebar.jsx              # Navigation sidebar
│   │   │   ├── Header.jsx               # Top header
│   │   │   ├── ApplicationDetailModal.jsx  # Review modal
│   │   │   └── ApplicationDetailModal.css
│   │   └── shared/
│   │       └── ProtectedRoute.jsx       # Auth guard
│   │
│   ├── context/
│   │   └── AuthContext.jsx              # Auth state management
│   │
│   ├── services/
│   │   ├── supabase.js                  # Supabase client
│   │   └── sheetdb.js                   # SheetDB (optional)
│   │
│   ├── App.jsx                          # Router setup
│   ├── App.css                          # Shared styles
│   ├── index.css                        # Design system
│   └── main.jsx                         # Entry point
│
├── .env.local                           # Environment variables
├── natbolt_optimized_schema.sql         # Database schema
├── SCHEMA_COMPARISON.md                 # PRD vs Optimized comparison
├── SETUP_GUIDE.md                       # Step-by-step setup
├── ADMIN_PANEL_README.md                # This file
└── package.json
```

---

## 🔐 Authentication Flow

```
1. User visits /admin/login
   ↓
2. Enters email/password
   ↓
3. Supabase Auth validates credentials
   ↓
4. AuthContext fetches admin_users record
   ↓
5. ProtectedRoute checks auth status
   ↓
6. Redirects to /admin dashboard
```

---

## 🏪 Garage Approval Flow

```
1. Garage submits application
   ↓
2. Data saved to unified_garage_applications (40 fields)
   ↓
3. Admin reviews in ApplicationDetailModal
   ↓
4. Admin clicks "Approve & Go Live"
   ↓
5. RPC function approve_garage_application_atomic()
   ├── Creates garage_owner_users
   ├── Creates garages
   ├── Creates garage_kyc (hashed sensitive data)
   ├── Creates garage_bank_accounts
   ├── Normalizes opening_hours → garage_opening_hours
   ├── Normalizes services_pricing → garage_services
   ├── Normalizes supported_brands → garage_brands
   └── Normalizes specializations → garage_specializations
   ↓
6. Garage is LIVE (verification_status = 'approved')
```

---

## 🎨 Design System

Matches current landing page styling:

**Colors:**
- Primary: `#F26122` (Orange)
- Success: `#4CBB17` (Green)
- Error: `#DC3545` (Red)
- Background: `#FAFAFA`

**Fonts:**
- DaggerSquare (brand)
- Inter (UI)

**Spacing:**
- Uses CSS variables from index.css
- Consistent with landing page

---

## 🔄 Routing Structure

```
Public Routes:
  /                  → LandingPage (booking form)
  /admin/login       → Login page

Protected Routes (requires auth):
  /admin             → Dashboard
  /admin/garage-approvals  → Garage Approvals ✅
  /admin/garages     → Garages List (coming soon)
  /admin/bookings    → Bookings List (Phase 2)
  /admin/customers   → Customers List (Phase 2)
```

---

## 📊 Admin User Roles

| Role | Permissions |
|------|-------------|
| **super_admin** | Full access (approve, reject, delete) |
| **admin** | Review and approve applications |
| **viewer** | Read-only access |

Configure role in SQL:
```sql
UPDATE admin_users
SET role = 'super_admin'
WHERE email = 'your@email.com';
```

---

## 🚧 Phase 2 (Coming Soon)

### Bookings Management
- ⏭️ List all bookings from landing page
- ⏭️ Filter by status, date, customer
- ⏭️ Update booking status
- ⏭️ Assign mechanic
- ⏭️ View booking history

### Analytics Dashboard
- ⏭️ Today's revenue
- ⏭️ Popular services
- ⏭️ Customer metrics
- ⏭️ Charts and graphs

### Customer Management
- ⏭️ Customer list
- ⏭️ Booking history per customer
- ⏭️ Vehicle history

---

## ✨ Key Features

### Security
- ✅ Row Level Security (RLS) enabled
- ✅ Sensitive data hashed (Aadhar, PAN, DL)
- ✅ Bank account numbers encrypted
- ✅ Protected routes with auth guard
- ✅ Admin-only access to tables

### Performance
- ✅ 40+ indexes for fast queries
- ✅ Composite indexes for common filters
- ✅ Partial indexes for hot subsets
- ✅ GIN indexes for JSONB queries

### Data Integrity
- ✅ Atomic approval (all tables or none)
- ✅ Automatic audit trail
- ✅ Foreign key constraints
- ✅ CHECK constraints for validation

---

## 🐛 Troubleshooting

See [SETUP_GUIDE.md](./SETUP_GUIDE.md) for detailed troubleshooting steps.

Common issues:
- **Login fails**: Check if user exists in both Auth and admin_users
- **RPC not found**: Ensure schema was fully executed
- **Permission denied**: Update RLS policies with auth.uid()

---

## 📝 Notes

- Landing page booking form unchanged (Phase 2)
- SheetDB still functional as backup
- Same domain for landing + admin (`/admin` routes)
- Single Supabase project for everything
- Monorepo approach (no separate admin repo)

---

**Status: Phase 1 Complete ✅**

Next: Run setup guide and test the admin panel!
