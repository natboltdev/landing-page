# NatBolt Admin Panel - Setup Guide

## Overview

This guide will help you set up the admin panel for managing garage applications in your existing Supabase project.

---

## Step 1: Run Database Schema

1. **Open Supabase Dashboard**
   - Go to https://supabase.com/dashboard
   - Select your project: `onlcyiigkudpehnfmysl`

2. **Run SQL Migration**
   - Go to SQL Editor (left sidebar)
   - Click "New Query"
   - Copy the entire contents of `natbolt_optimized_schema.sql`
   - Paste into the SQL editor
   - Click "Run" button

   **Expected Result:** All tables, indexes, triggers, and functions will be created.

---

## Step 2: Create First Admin User

After running the schema, you need to create your first admin user.

### Option A: Via Supabase Auth Dashboard (Recommended)

1. Go to **Authentication** → **Users** in Supabase Dashboard
2. Click "Add User" → "Create new user"
3. Enter:
   - Email: `admin@natbolt.com` (or your email)
   - Password: Create a strong password
   - Auto-confirm user: ✅ YES
4. Click "Create User"
5. Copy the User ID from the list

### Option B: Via SQL

```sql
-- Note: User ID will be auto-generated
-- You'll use email/password to login
```

6. **Link Auth User to Admin Users Table**

Go back to SQL Editor and run:

```sql
-- Replace 'USER_ID_HERE' with the actual UUID from step 5
-- Replace email with your admin email
INSERT INTO admin_users (
  user_id,
  email,
  name,
  role,
  is_active
) VALUES (
  'USER_ID_HERE',  -- Paste the UUID from Supabase Auth Users
  'admin@natbolt.com',
  'Admin User',
  'super_admin',
  true
);
```

**Example:**
```sql
INSERT INTO admin_users (
  user_id,
  email,
  name,
  role,
  is_active
) VALUES (
  'a1b2c3d4-1234-5678-90ab-cdef12345678',
  'admin@natbolt.com',
  'Admin User',
  'super_admin',
  true
);
```

---

## Step 3: Update RLS Policies

The schema includes basic RLS policies, but they need to be updated to work with Supabase Auth.

Run this SQL to update the policy to use Supabase's `auth.uid()`:

```sql
-- Drop existing policies
DROP POLICY IF EXISTS "Admin users can view all bookings" ON bookings;
DROP POLICY IF EXISTS "Admin users can update bookings" ON bookings;
DROP POLICY IF EXISTS "Admins can read all applications" ON unified_garage_applications;
DROP POLICY IF EXISTS "Admins can update applications" ON unified_garage_applications;

-- Recreate with correct auth check
CREATE POLICY "Admin users can view all bookings" ON bookings
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE user_id = auth.uid() AND is_active = true
    )
  );

CREATE POLICY "Admin users can update bookings" ON bookings
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE user_id = auth.uid() AND is_active = true
    )
  );

CREATE POLICY "Admins can read all applications" ON unified_garage_applications
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE user_id = auth.uid() AND is_active = true
    )
  );

CREATE POLICY "Admins can update applications" ON unified_garage_applications
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE user_id = auth.uid() AND is_active = true
    )
  );
```

---

## Step 4: Test the Setup

1. **Start the Development Server**
   ```bash
   npm run dev
   ```

2. **Navigate to Admin Login**
   - Open browser: http://localhost:5173/admin/login
   - Enter the email and password you created in Step 2
   - Click "Sign In"

3. **Expected Result:**
   - You should be redirected to the Admin Dashboard
   - You'll see 4 stat cards (with "-" values for now)
   - Sidebar navigation should be visible

4. **Test Garage Approvals Page**
   - Click "Garage Approvals" in sidebar
   - You should see an empty table (no applications yet)
   - Tabs: Pending, Approved, Rejected, All

---

## Step 5: Create Test Garage Application (Optional)

To test the approval flow, insert a test application:

```sql
INSERT INTO unified_garage_applications (
  owner_full_name,
  owner_mobile_number,
  owner_email_address,
  garage_name,
  tagline,
  description,
  address_line1,
  city,
  state,
  pincode,
  latitude,
  longitude,
  capacity,
  experience_years,
  mechanics_count,
  doorstep_service_available,
  opening_hours,
  services_pricing,
  supported_brands,
  vehicle_type,
  specializations,
  business_license_no,
  driving_license_no,
  aadhar_card_no,
  application_status,
  submitted_at
) VALUES (
  'John Doe',
  '9876543210',
  'john@example.com',
  'Speed Masters Auto',
  'Fast & Reliable Service',
  'We provide quality bike service',
  '123 MG Road',
  'Hyderabad',
  'Telangana',
  '500001',
  17.385044,
  78.486671,
  10,
  5,
  3,
  true,
  '{"Monday": {"isOpen": true, "openTime": "09:00", "closeTime": "18:00"}, "Tuesday": {"isOpen": true, "openTime": "09:00", "closeTime": "18:00"}, "Wednesday": {"isOpen": true, "openTime": "09:00", "closeTime": "18:00"}, "Thursday": {"isOpen": true, "openTime": "09:00", "closeTime": "18:00"}, "Friday": {"isOpen": true, "openTime": "09:00", "closeTime": "18:00"}, "Saturday": {"isOpen": true, "openTime": "09:00", "closeTime": "18:00"}, "Sunday": {"isOpen": false, "openTime": null, "closeTime": null}}',
  '[{"serviceId": "general", "price": 500}, {"serviceId": "tyre", "price": 200}]',
  '["Honda", "TVS", "Bajaj"]',
  'petrol',
  '["Engine Specialist", "Brake Expert"]',
  'BL123456',
  'DL1234567890',
  '123456789012',
  'pending',
  now()
);
```

Now refresh the Garage Approvals page - you should see 1 pending application!

---

## Step 6: Test Approval Flow

1. **Click "View Details"** on the test application
2. **Modal should open** with 5 tabs
3. **Navigate through tabs** to review all information
4. **Click "Approve & Go Live"** button
5. **Confirm** the approval
6. **Expected Result:**
   - Success message appears
   - Modal closes
   - Application disappears from Pending tab
   - Appears in Approved tab

7. **Verify in Database:**
   ```sql
   -- Check garage was created
   SELECT * FROM garages ORDER BY created_at DESC LIMIT 1;

   -- Check all normalized tables were created
   SELECT * FROM garage_owner_users ORDER BY created_at DESC LIMIT 1;
   SELECT * FROM garage_kyc ORDER BY created_at DESC LIMIT 1;
   SELECT * FROM garage_opening_hours ORDER BY created_at DESC LIMIT 7;
   SELECT * FROM garage_services ORDER BY created_at DESC LIMIT 5;
   ```

---

## Troubleshooting

### Issue: "Failed to sign in"
**Solution:** Check if the user exists in both:
1. Supabase Auth Users table
2. `admin_users` table with matching `user_id`

### Issue: "RPC function not found"
**Solution:** Ensure `approve_garage_application_atomic` function was created. Run:
```sql
SELECT proname FROM pg_proc WHERE proname = 'approve_garage_application_atomic';
```

### Issue: "Permission denied"
**Solution:** Check RLS policies are updated with `auth.uid()` as shown in Step 3.

### Issue: Modal doesn't open
**Solution:** Check browser console for errors. Likely JSONB parsing issue. Ensure test data has valid JSON.

---

## Adding More Admin Users

To add additional admins:

1. Create user in Supabase Auth (Authentication → Users)
2. Run SQL:
   ```sql
   INSERT INTO admin_users (user_id, email, name, role, is_active)
   VALUES (
     'NEW_USER_UUID',
     'newadmin@natbolt.com',
     'New Admin',
     'admin',  -- or 'super_admin' or 'viewer'
     true
   );
   ```

---

## Next Steps

1. **Build Public Garage Onboarding Form** (if needed)
   - Create a public-facing form for garages to apply
   - Submit to `unified_garage_applications` table

2. **Add Bookings Management** (Phase 2)
   - List all bookings
   - Update status
   - View customer details

3. **Add Analytics Dashboard** (Phase 2)
   - Today's revenue
   - Popular services
   - Customer metrics

---

## File Structure Reference

```
landing-page/
├── src/
│   ├── pages/
│   │   ├── public/
│   │   │   └── LandingPage.jsx (Booking form)
│   │   └── admin/
│   │       ├── Login.jsx ✅
│   │       ├── Dashboard.jsx ✅
│   │       └── GarageApprovals.jsx ✅
│   ├── components/
│   │   ├── admin/
│   │   │   ├── AdminLayout.jsx ✅
│   │   │   ├── Sidebar.jsx ✅
│   │   │   ├── Header.jsx ✅
│   │   │   └── ApplicationDetailModal.jsx ✅
│   │   └── shared/
│   │       └── ProtectedRoute.jsx ✅
│   ├── context/
│   │   └── AuthContext.jsx ✅
│   └── App.jsx ✅ (Router)
├── .env.local (Supabase credentials)
└── natbolt_optimized_schema.sql (Database schema)
```

---

## Support

If you encounter any issues:
1. Check browser console for errors
2. Check Supabase logs (Dashboard → Logs)
3. Verify all SQL queries ran successfully
4. Ensure .env.local has correct credentials with `VITE_` prefix

---

**Setup Complete! 🎉**

Your admin panel is now ready to manage garage applications.
