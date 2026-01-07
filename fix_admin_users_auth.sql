-- ============================================================================
-- Fix admin_users table to work with Supabase Auth
-- ============================================================================
-- Run this AFTER running natbolt_optimized_schema.sql
-- This fixes the user_id column to use UUID instead of BIGINT for Supabase Auth
-- ============================================================================

-- Drop existing admin_users table if using BIGINT
DROP TABLE IF EXISTS natbolt.admin_users CASCADE;

-- Recreate with UUID for Supabase Auth compatibility
CREATE TABLE natbolt.admin_users (
  user_id UUID PRIMARY KEY,  -- Links to auth.users.id in Supabase
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin'
    CHECK (role IN ('admin', 'super_admin', 'viewer')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX ON natbolt.admin_users (LOWER(email));
CREATE INDEX ON natbolt.admin_users (created_at DESC);
CREATE INDEX ON natbolt.admin_users (is_active) WHERE is_active = true;

-- ============================================================================
-- Update RLS Policies to use auth.uid()
-- ============================================================================

-- Bookings policies
DROP POLICY IF EXISTS "Admin users can view all bookings" ON natbolt.bookings;
DROP POLICY IF EXISTS "Admin users can update bookings" ON natbolt.bookings;
DROP POLICY IF EXISTS "Admin users can view all customers" ON natbolt.customers;

CREATE POLICY "Admin users can view all bookings" ON natbolt.bookings
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM natbolt.admin_users
      WHERE user_id = auth.uid() AND is_active = true
    )
  );

CREATE POLICY "Admin users can update bookings" ON natbolt.bookings
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM natbolt.admin_users
      WHERE user_id = auth.uid() AND is_active = true
    )
  );

CREATE POLICY "Admin users can view all customers" ON natbolt.customers
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM natbolt.admin_users
      WHERE user_id = auth.uid() AND is_active = true
    )
  );

-- Garage applications policies
DROP POLICY IF EXISTS "Admins can read all applications" ON natbolt.unified_garage_applications;
DROP POLICY IF EXISTS "Admins can update applications" ON natbolt.unified_garage_applications;
DROP POLICY IF EXISTS "Anyone can insert applications" ON natbolt.unified_garage_applications;

CREATE POLICY "Admins can read all applications" ON natbolt.unified_garage_applications
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM natbolt.admin_users
      WHERE user_id = auth.uid() AND is_active = true
    )
  );

CREATE POLICY "Admins can update applications" ON natbolt.unified_garage_applications
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM natbolt.admin_users
      WHERE user_id = auth.uid() AND is_active = true
    )
  );

CREATE POLICY "Anyone can insert applications" ON natbolt.unified_garage_applications
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

-- ============================================================================
-- Fix bookings table FK to admin_users
-- ============================================================================

-- Drop old constraint if exists
ALTER TABLE natbolt.bookings DROP CONSTRAINT IF EXISTS bookings_assigned_mechanic_id_fkey;

-- Add new constraint with UUID
ALTER TABLE natbolt.bookings
  ADD CONSTRAINT bookings_assigned_mechanic_id_fkey
  FOREIGN KEY (assigned_mechanic_id)
  REFERENCES natbolt.admin_users(user_id);

-- Note: assigned_mechanic_id column needs to be UUID type
-- If it's BIGINT, you'll need to alter it or just not use mechanic assignment for now

-- ============================================================================
-- Instructions for Adding Admin Users
-- ============================================================================

/*

Step 1: Create user in Supabase Auth Dashboard
  - Go to Authentication → Users
  - Click "Add User"
  - Enter email and password
  - Auto-confirm user: YES
  - Copy the User ID (UUID)

Step 2: Link to admin_users table
  Run this SQL (replace values):

  INSERT INTO natbolt.admin_users (user_id, email, name, role, is_active)
  VALUES (
    'PASTE_USER_UUID_HERE',  -- From Supabase Auth
    'admin@natbolt.com',
    'Admin User',
    'super_admin',
    true
  );

Example:
  INSERT INTO natbolt.admin_users (user_id, email, name, role, is_active)
  VALUES (
    'a1b2c3d4-1234-5678-90ab-cdef12345678',
    'admin@natbolt.com',
    'Admin User',
    'super_admin',
    true
  );

*/
