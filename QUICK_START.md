# Quick Start - NatBolt Admin Panel

Get your admin panel running in 30 minutes!

---

## Prerequisites ✅

- [x] Supabase project created: `onlcyiigkudpehnfmysl`
- [x] .env.local configured with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
- [x] Node.js and npm installed

---

## Step 1: Database Setup (15 min)

### 1.1 Open Supabase SQL Editor
```
1. Go to https://supabase.com/dashboard
2. Select project: onlcyiigkudpehnfmysl
3. Click "SQL Editor" in left sidebar
4. Click "New Query"
```

### 1.2 Run Schema Migration
```sql
-- Copy ENTIRE contents of natbolt_optimized_schema.sql
-- Paste into SQL editor
-- Click "Run"
-- Wait for "Success" message
```

### 1.3 Fix Admin Users Table for Supabase Auth
```sql
-- Copy ENTIRE contents of fix_admin_users_auth.sql
-- Paste into SQL editor
-- Click "Run"
```

### 1.4 Create First Admin User

**Go to Authentication → Users in Supabase Dashboard**

1. Click "Add User"
2. Enter:
   - Email: `your@email.com`
   - Password: (create strong password)
   - Auto-confirm user: ✅ **YES**
3. Click "Create User"
4. **COPY THE USER ID** (UUID) from the users list

**Link to admin_users table (SQL Editor):**
```sql
-- Replace with YOUR values
INSERT INTO admin_users (user_id, email, name, role, is_active)
VALUES (
  'PASTE_UUID_HERE',  -- From step 4 above
  'your@email.com',   -- Your email
  'Your Name',        -- Your name
  'super_admin',      -- Role
  true
);
```

✅ **Database setup complete!**

---

## Step 2: Run Dev Server (2 min)

```bash
# In terminal (already in landing-page directory)
npm run dev
```

Expected output:
```
VITE v7.2.4  ready in 500 ms

➜  Local:   http://localhost:5173/
➜  Network: use --host to expose
```

---

## Step 3: Login to Admin Panel (1 min)

1. Open browser: http://localhost:5173/admin/login
2. Enter email and password from Step 1.4
3. Click "Sign In"

**Expected Result:**
- ✅ Redirected to http://localhost:5173/admin
- ✅ See dashboard with 4 stat cards
- ✅ See sidebar navigation

---

## Step 4: Test Garage Approvals (10 min)

### 4.1 Navigate to Garage Approvals
- Click "Garage Approvals" in sidebar
- Should see empty table with "No applications found"

### 4.2 Create Test Application

**Go back to Supabase SQL Editor and run:**

```sql
INSERT INTO unified_garage_applications (
  owner_full_name, owner_mobile_number, owner_email_address,
  garage_name, tagline, description,
  address_line1, city, state, pincode,
  latitude, longitude, capacity, experience_years, mechanics_count,
  doorstep_service_available,
  opening_hours, services_pricing, supported_brands,
  vehicle_type, specializations,
  business_license_no, driving_license_no, aadhar_card_no,
  application_status
) VALUES (
  'Test Owner', '9876543210', 'test@example.com',
  'Test Garage', 'Best Service', 'We provide quality service',
  '123 Test Street', 'Hyderabad', 'Telangana', '500001',
  17.385044, 78.486671, 10, 5, 3, true,
  '{"Monday":{"isOpen":true,"openTime":"09:00","closeTime":"18:00"},"Tuesday":{"isOpen":true,"openTime":"09:00","closeTime":"18:00"},"Wednesday":{"isOpen":true,"openTime":"09:00","closeTime":"18:00"},"Thursday":{"isOpen":true,"openTime":"09:00","closeTime":"18:00"},"Friday":{"isOpen":true,"openTime":"09:00","closeTime":"18:00"},"Saturday":{"isOpen":true,"openTime":"09:00","closeTime":"18:00"},"Sunday":{"isOpen":false}}',
  '[{"serviceId":"general","price":500},{"serviceId":"tyre","price":200}]',
  '["Honda","TVS","Bajaj"]',
  'petrol',
  '["Engine Specialist"]',
  'BL123456', 'DL1234567890', '123456789012',
  'pending'
);
```

### 4.3 Refresh Admin Panel
- Go back to browser
- Refresh page (or navigate to Garage Approvals again)
- **Should see 1 pending application!**

### 4.4 Review Application
1. Click "View Details" button
2. Modal opens with 5 tabs
3. Click through all tabs:
   - Owner Info
   - Business
   - Services
   - Documents
   - Bank Details

### 4.5 Approve Application
1. Click "Approve & Go Live" button
2. Confirm approval
3. Wait for "Garage approved successfully!" message
4. Modal closes, application moves to "Approved" tab

### 4.6 Verify in Database

**Go to Supabase SQL Editor:**

```sql
-- Check garage was created
SELECT id, garage_name, verification_status, is_active
FROM garages
ORDER BY created_at DESC LIMIT 1;

-- Check all related tables
SELECT COUNT(*) as owner_count FROM garage_owner_users;
SELECT COUNT(*) as kyc_count FROM garage_kyc;
SELECT COUNT(*) as hours_count FROM garage_opening_hours;
SELECT COUNT(*) as services_count FROM garage_services;
```

**Expected:**
- ✅ 1 garage with status 'approved'
- ✅ 1 owner user
- ✅ 1 KYC record
- ✅ 7 opening hours (one per day)
- ✅ 2+ service records

---

## Step 5: Test Rejection (Optional)

### 5.1 Create Another Test Application
```sql
-- Run the INSERT from Step 4.2 again
-- (Just change garage_name to 'Test Garage 2')
```

### 5.2 Reject Application
1. Click "View Details" on new application
2. Click "Reject" button
3. Enter rejection reason (min 20 chars)
4. Click "Confirm Rejection"
5. Application moves to "Rejected" tab

---

## Troubleshooting

### Issue: Can't login
**Fix:**
```sql
-- Check if user exists
SELECT * FROM admin_users WHERE email = 'your@email.com';

-- If no result, run Step 1.4 again
```

### Issue: "RPC function not found"
**Fix:**
```bash
# Ensure fix_admin_users_auth.sql was run
# Go to SQL Editor and run it again
```

### Issue: Modal doesn't show data
**Fix:**
- Check browser console for errors
- Likely JSONB parsing issue
- Ensure test data has valid JSON strings

### Issue: Can't approve application
**Fix:**
```sql
-- Check if RPC function exists
SELECT proname FROM pg_proc
WHERE proname = 'approve_garage_application_atomic';

-- If no result, run natbolt_optimized_schema.sql again
```

---

## Success Checklist ✅

After completing all steps, you should have:

- [x] Admin can login
- [x] Dashboard loads
- [x] Garage approvals page shows test application
- [x] Modal opens and shows all fields
- [x] Approve button creates garage in database
- [x] Reject button works
- [x] Filter tabs work (Pending/Approved/Rejected)

---

## What Next?

### Option 1: Build Public Garage Form
Create a public-facing form for garages to submit applications
- Form posts to `unified_garage_applications`
- Admin reviews in admin panel

### Option 2: Start Phase 2
Add bookings management and customer management
- See ADMIN_PANEL_README.md for roadmap

### Option 3: Deploy to Production
- Deploy to Vercel/Netlify
- Update .env with production Supabase URL
- Configure custom domain

---

## Useful Commands

```bash
# Start dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run linter
npm run lint
```

---

## Important URLs

**Development:**
- Landing Page: http://localhost:5173/
- Admin Login: http://localhost:5173/admin/login
- Admin Dashboard: http://localhost:5173/admin
- Garage Approvals: http://localhost:5173/admin/garage-approvals

**Supabase:**
- Dashboard: https://supabase.com/dashboard/project/onlcyiigkudpehnfmysl
- SQL Editor: https://supabase.com/dashboard/project/onlcyiigkudpehnfmysl/sql
- Auth Users: https://supabase.com/dashboard/project/onlcyiigkudpehnfmysl/auth/users

---

## Need More Help?

1. **Setup Issues:** Check [SETUP_GUIDE.md](./SETUP_GUIDE.md)
2. **Feature Overview:** Read [ADMIN_PANEL_README.md](./ADMIN_PANEL_README.md)
3. **Database Questions:** See [SCHEMA_COMPARISON.md](./SCHEMA_COMPARISON.md)
4. **Implementation Details:** Review [IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md)

---

**You're all set! 🚀**

Start accepting and approving garage applications now!
