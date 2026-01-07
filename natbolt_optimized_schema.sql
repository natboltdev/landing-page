-- ============================================================================
-- NatBolt Optimized PostgreSQL Schema
-- ============================================================================
-- Purpose: Complete database schema for NatBolt bike service platform
-- Optimized with PostgreSQL best practices (Jan 2025)
-- Includes: Landing page bookings + Admin panel + Garage onboarding
-- ============================================================================

-- Create natbolt schema
CREATE SCHEMA IF NOT EXISTS natbolt;

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- For fuzzy text search

-- ============================================================================
-- ENUMERATED TYPES
-- ============================================================================

-- Vehicle type ENUM
CREATE TYPE natbolt."2w_vehicle_type" AS ENUM ('petrol', 'electric', 'cng');

-- ============================================================================
-- SECTION 1: ADMIN USERS & AUTHENTICATION
-- ============================================================================

-- Admin users for the admin panel
CREATE TABLE natbolt.admin_users (
  user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL, -- Use crypt() from pgcrypto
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
-- SECTION 2: CUSTOMERS & VEHICLES (Landing Page)
-- ============================================================================

-- Customers table (normalized from bookings)
CREATE TABLE natbolt.customers (
  customer_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX ON natbolt.customers (phone);
CREATE INDEX ON natbolt.customers (LOWER(name)); -- For name search
CREATE INDEX ON natbolt.customers (created_at DESC);

-- Vehicles table (normalized)
CREATE TABLE natbolt.vehicles (
  vehicle_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id BIGINT NOT NULL REFERENCES natbolt.customers(customer_id) ON DELETE CASCADE,
  vehicle_type natbolt."2w_vehicle_type" NOT NULL,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  reg_number TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX ON natbolt.vehicles (LOWER(reg_number));
CREATE INDEX ON natbolt.vehicles (customer_id);
CREATE INDEX ON natbolt.vehicles (created_at DESC);

-- ============================================================================
-- SECTION 3: BOOKINGS & STATUS TRACKING
-- ============================================================================

-- Bookings table (main transactional table)
CREATE TABLE natbolt.bookings (
  booking_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  booking_code TEXT NOT NULL, -- Display ID like "BK123ABC"
  customer_id BIGINT NOT NULL REFERENCES natbolt.customers(customer_id),
  vehicle_id BIGINT NOT NULL REFERENCES natbolt.vehicles(vehicle_id),

  -- Service details
  services TEXT[] NOT NULL, -- Array of service IDs
  custom_problem TEXT, -- For "others" service
  total_price NUMERIC(10,2) NOT NULL CHECK (total_price >= 0),

  -- Scheduling
  service_date DATE NOT NULL,
  pickup_time TEXT NOT NULL,
  pickup_address TEXT NOT NULL,

  -- Status tracking
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'picked_up', 'in_service', 'completed', 'delivered', 'cancelled')),

  -- Assignment
  assigned_mechanic_id BIGINT REFERENCES natbolt.admin_users(user_id),

  -- Metadata
  notes TEXT,
  internal_notes TEXT, -- Admin-only notes
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX ON natbolt.bookings (booking_code);
CREATE INDEX ON natbolt.bookings (customer_id);
CREATE INDEX ON natbolt.bookings (vehicle_id);
CREATE INDEX ON natbolt.bookings (status);
CREATE INDEX ON natbolt.bookings (service_date);
CREATE INDEX ON natbolt.bookings (created_at DESC); -- For recent bookings
CREATE INDEX ON natbolt.bookings (assigned_mechanic_id) WHERE assigned_mechanic_id IS NOT NULL;

-- Composite index for common admin queries
CREATE INDEX ON natbolt.bookings (status, service_date DESC);

-- Partial index for active bookings
CREATE INDEX ON natbolt.bookings (customer_id, status)
  WHERE status IN ('pending', 'confirmed', 'picked_up', 'in_service');

-- ============================================================================
-- SECTION 4: BOOKING STATUS HISTORY (Audit Trail)
-- ============================================================================

CREATE TABLE natbolt.booking_status_history (
  history_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  booking_id BIGINT NOT NULL REFERENCES natbolt.bookings(booking_id) ON DELETE CASCADE,
  old_status TEXT,
  new_status TEXT NOT NULL,
  changed_by BIGINT REFERENCES natbolt.admin_users(user_id),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX ON natbolt.booking_status_history (booking_id, created_at DESC);
CREATE INDEX ON natbolt.booking_status_history (created_at DESC);

-- ============================================================================
-- SECTION 5: ANALYTICS & REPORTING
-- ============================================================================

-- Daily analytics (materialized for performance)
CREATE TABLE natbolt.daily_analytics (
  date DATE PRIMARY KEY,
  total_bookings INTEGER NOT NULL DEFAULT 0,
  total_revenue NUMERIC(10,2) NOT NULL DEFAULT 0,
  completed_bookings INTEGER NOT NULL DEFAULT 0,
  cancelled_bookings INTEGER NOT NULL DEFAULT 0,
  pending_bookings INTEGER NOT NULL DEFAULT 0,
  service_breakdown JSONB NOT NULL DEFAULT '{}', -- {"general": 10, "tyre": 5, ...}
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX ON natbolt.daily_analytics (date DESC);

-- ============================================================================
-- SECTION 6: SERVICE CATALOG
-- ============================================================================
create table natbolt.brands (
  id serial not null,
  name text not null,
  logo_url text null,
  is_active boolean null default true,
  display_order integer null default 0,
  description text null,
  country text null,
  is_popular boolean null,
  created_at timestamp with time zone null,
  updated_at timestamp with time zone null,
  vehicle_type text not null default '2w'::text,
  constraint brands_pkey primary key (id),
  constraint brands_name_key unique (name),
  constraint brands_vehicle_type_check check (
    (
      vehicle_type = any (array['2w'::text, '4w'::text])
    )
  )
);


create table natbolt.specializations (
  id serial not null,
  name text not null,
  description text null,
  is_active boolean null default true,
  display_order integer null default 0,
  constraint specializations_pkey primary key (id),
  constraint specializations_name_key unique (name)
);


-- Service configurations (dynamic services)
create table natbolt.service_categories (
  id serial not null,
  name text not null,
  description text null,
  icon text null,
  is_active boolean null default true,
  display_order integer null default 0,
  constraint service_categories_pkey primary key (id),
  constraint service_categories_name_key unique (name)
);

create table natbolt.services (
  id serial not null,
  name text not null,
  category_id integer null,
  description text null,
  base_price numeric(10, 2) null,
  price_unit text null default 'per service'::text,
  is_active boolean null default true,
  display_order integer null default 0,
  constraint services_pkey primary key (id),
  constraint services_name_key unique (name),
  constraint services_category_id_fkey foreign KEY (category_id) references natbolt.service_categories (id)
) TABLESPACE pg_default;

-- ============================================================================
-- SECTION 7: GARAGE ONBOARDING - UNIFIED APPLICATION
-- ============================================================================

-- Unified garage applications (single staging table)
CREATE TABLE natbolt.unified_garage_applications (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

  -- ============================================
  -- SECTION 1: OWNER INFORMATION
  -- ============================================
  owner_full_name TEXT NOT NULL,
  owner_mobile_number TEXT NOT NULL,
  owner_email_address TEXT,

  -- ============================================
  -- SECTION 2: BUSINESS INFORMATION
  -- ============================================
  garage_name TEXT NOT NULL,
  tagline TEXT,
  description TEXT,

  -- Address
  address_line1 TEXT NOT NULL,
  address_line2 TEXT,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  pincode TEXT NOT NULL CHECK (pincode ~ '^[1-9][0-9]{5}$'),

  -- Location
  latitude NUMERIC(10,8),
  longitude NUMERIC(11,8),
  location_accuracy_m INTEGER,

  -- Capacity & Experience
  capacity INTEGER NOT NULL CHECK (capacity >= 0),
  experience_years INTEGER NOT NULL CHECK (experience_years BETWEEN 0 AND 50),
  mechanics_count INTEGER NOT NULL CHECK (mechanics_count >= 0),
  average_rating INTEGER DEFAULT 0 CHECK (average_rating BETWEEN 0 AND 5),
  doorstep_service_available BOOLEAN NOT NULL DEFAULT false,

  -- ============================================
  -- SECTION 3: SERVICES & SPECIALIZATIONS
  -- ============================================
  opening_hours JSONB NOT NULL,
  -- Example: {"Monday": {"isOpen": true, "openTime": "09:00", "closeTime": "18:00"}, ...}

  services_pricing JSONB NOT NULL,
  -- Example: [{"serviceId": "general", "price": 500}, {"serviceId": "tyre", "price": 300}]

  supported_brands JSONB NOT NULL,
  -- Example: ["Honda", "TVS", "Bajaj"]

  vehicle_type natbolt."2w_vehicle_type" NOT NULL DEFAULT 'petrol',

  specializations JSONB NOT NULL,
  -- Example: ["Engine Specialist", "Electric Bike Expert"]

  -- ============================================
  -- SECTION 4: KYC DOCUMENTS
  -- ============================================
  -- Business Documents
  business_license_no TEXT,
  business_license_url TEXT,

  -- Identity Documents
  driving_license_no TEXT,
  driving_license_url TEXT,
  aadhar_card_no TEXT,
  aadhar_card_url TEXT,
  pan_card_no TEXT,
  pan_card_url TEXT,

  -- Optional Business Documents
  gstin TEXT CHECK (gstin ~ '^[0-9A-Z]{15}$' OR gstin IS NULL),
  gst_certificate_url TEXT,

  -- Shop Photos
  shop_photo1 TEXT,
  shop_photo2 TEXT,
  shop_photo3 TEXT,

  -- ============================================
  -- SECTION 5: BANK DETAILS
  -- ============================================
  bank_account_holder_name TEXT,
  bank_account_number TEXT, -- Will be encrypted before storage
  bank_ifsc_code TEXT CHECK (bank_ifsc_code ~ '^[A-Z]{4}0[A-Z0-9]{6}$' OR bank_ifsc_code IS NULL),
  bank_branch_name TEXT,
  bank_passbook_url TEXT,

  -- ============================================
  -- APPLICATION METADATA
  -- ============================================
  application_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (application_status IN ('pending', 'approved', 'rejected')),

  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMPTZ,
  reviewed_by TEXT,
  review_notes TEXT,

  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for unified_garage_applications
CREATE INDEX ON natbolt.unified_garage_applications (application_status);
CREATE INDEX ON natbolt.unified_garage_applications (submitted_at DESC);
CREATE INDEX ON natbolt.unified_garage_applications (owner_mobile_number);
CREATE INDEX ON natbolt.unified_garage_applications (city);
CREATE INDEX ON natbolt.unified_garage_applications (LOWER(garage_name)); -- For search

-- GIN index for JSONB fields (for efficient querying)
CREATE INDEX ON natbolt.unified_garage_applications USING GIN (services_pricing);
CREATE INDEX ON natbolt.unified_garage_applications USING GIN (supported_brands);

-- ============================================================================
-- SECTION 8: GARAGE OWNER USERS
-- ============================================================================

CREATE TABLE natbolt.garage_owner_users (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  owner_full_name TEXT NOT NULL,
  mobile_number TEXT NOT NULL,
  email_address TEXT,
  owner_status TEXT NOT NULL DEFAULT 'approved'
    CHECK (owner_status IN ('approved', 'suspended', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX ON natbolt.garage_owner_users (mobile_number);
CREATE INDEX ON natbolt.garage_owner_users (owner_status);

-- ============================================================================
-- SECTION 9: GARAGES (Main Table)
-- ============================================================================

CREATE TABLE natbolt.garages (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  owner_user_id BIGINT NOT NULL REFERENCES natbolt.garage_owner_users(id),

  -- Basic Info
  garage_name TEXT NOT NULL,
  tagline TEXT,
  description TEXT,

  -- Location
  address TEXT NOT NULL, -- Combined address for display
  address_line1 TEXT NOT NULL,
  address_line2 TEXT,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  pincode TEXT NOT NULL,
  latitude NUMERIC(10,8),
  longitude NUMERIC(11,8),
  location_accuracy_m INTEGER,

  -- Contact
  mobile_number TEXT NOT NULL,
  email_address TEXT,

  -- Capacity
  capacity INTEGER NOT NULL,
  experience_years INTEGER NOT NULL,
  mechanics_count INTEGER NOT NULL,
  vehicle_type natbolt."2w_vehicle_type" NOT NULL,
  doorstep_service_available BOOLEAN DEFAULT false,

  -- Media
  shop_photo1 TEXT,
  shop_photo2 TEXT,
  shop_photo3 TEXT,

  -- Business Details
  business_license_no TEXT,
  gstin TEXT,

  -- Status
  verification_status TEXT NOT NULL DEFAULT 'approved'
    CHECK (verification_status IN ('pending', 'approved', 'rejected')),
  listing_status TEXT NOT NULL DEFAULT 'published'
    CHECK (listing_status IN ('draft', 'published', 'unlisted')),
  is_active BOOLEAN NOT NULL DEFAULT true,

  -- Ratings
  average_rating NUMERIC(3,2) DEFAULT 0.00 CHECK (average_rating BETWEEN 0 AND 5),
  total_ratings INTEGER DEFAULT 0,

  -- Timestamps
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX ON natbolt.garages (owner_user_id);
CREATE INDEX ON natbolt.garages (city);
CREATE INDEX ON natbolt.garages (verification_status);
CREATE INDEX ON natbolt.garages (listing_status);
CREATE INDEX ON natbolt.garages (is_active) WHERE is_active = true;
CREATE INDEX ON natbolt.garages (LOWER(garage_name)); -- For search

-- Spatial index for location-based queries (if using PostGIS in future)
-- CREATE INDEX ON garages USING GIST (ll_to_earth(latitude, longitude));

-- ============================================================================
-- SECTION 10: GARAGE KYC
-- ============================================================================

CREATE TABLE natbolt.garage_kyc (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  garage_id BIGINT NOT NULL REFERENCES natbolt.garages(id) ON DELETE CASCADE,

  -- Business Documents
  business_license_no TEXT,
  business_license_url TEXT,

  -- Identity Documents (hashed)
  driving_license_no TEXT, -- SHA-256 hashed
  driving_license_url TEXT,
  aadhar_card_no TEXT, -- SHA-256 hashed
  aadhar_card_url TEXT,
  pan_card_no TEXT, -- SHA-256 hashed
  pan_card_url TEXT,

  -- GST
  gstin TEXT,
  gst_certificate_url TEXT,

  -- Terms
  terms_accepted BOOLEAN NOT NULL DEFAULT false,
  terms_accepted_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX ON natbolt.garage_kyc (garage_id);

-- ============================================================================
-- SECTION 11: GARAGE BANK ACCOUNTS
-- ============================================================================

CREATE TABLE natbolt.garage_bank_accounts (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  garage_id BIGINT NOT NULL REFERENCES natbolt.garages(id) ON DELETE CASCADE,

  account_holder_name TEXT NOT NULL,
  account_number TEXT NOT NULL, -- Encrypted
  ifsc_code TEXT NOT NULL,
  branch_name TEXT,
  passbook_url TEXT,

  is_primary BOOLEAN NOT NULL DEFAULT true,
  is_verified BOOLEAN NOT NULL DEFAULT false,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX ON natbolt.garage_bank_accounts (garage_id);
CREATE INDEX ON natbolt.garage_bank_accounts (is_primary) WHERE is_primary = true;

-- ============================================================================
-- SECTION 12: GARAGE NORMALIZED TABLES
-- ============================================================================

-- Garage opening hours (normalized from JSONB)
CREATE TABLE natbolt.garage_opening_hours (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  garage_id BIGINT NOT NULL REFERENCES natbolt.garages(id) ON DELETE CASCADE,
  weekday INTEGER NOT NULL CHECK (weekday BETWEEN 0 AND 6), -- 0=Sunday, 6=Saturday
  open_time TIME,
  close_time TIME,
  is_closed BOOLEAN NOT NULL DEFAULT false,

  UNIQUE (garage_id, weekday)
);

CREATE INDEX ON natbolt.garage_opening_hours (garage_id);

-- Garage services (normalized from JSONB)
CREATE TABLE natbolt.garage_services (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  garage_id BIGINT NOT NULL REFERENCES natbolt.garages(id) ON DELETE CASCADE,
  service_id TEXT NOT NULL REFERENCES natbolt.service_catalog(service_id),
  custom_price NUMERIC(10,2) NOT NULL CHECK (custom_price >= 0),

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE (garage_id, service_id)
);

CREATE INDEX ON natbolt.garage_services (garage_id);
CREATE INDEX ON natbolt.garage_services (service_id);

-- Garage brands (junction table)
CREATE TABLE natbolt.garage_brands (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  garage_id BIGINT NOT NULL REFERENCES natbolt.garages(id) ON DELETE CASCADE,
  brand_name TEXT NOT NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE (garage_id, brand_name)
);

CREATE INDEX ON natbolt.garage_brands (garage_id);
CREATE INDEX ON natbolt.garage_brands (brand_name);

-- Garage specializations (junction table)
CREATE TABLE natbolt.garage_specializations (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  garage_id BIGINT NOT NULL REFERENCES natbolt.garages(id) ON DELETE CASCADE,
  specialization_name TEXT NOT NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE (garage_id, specialization_name)
);

CREATE INDEX ON natbolt.garage_specializations (garage_id);
CREATE INDEX ON natbolt.garage_specializations (specialization_name);

-- ============================================================================
-- SECTION 13: TRIGGERS
-- ============================================================================

-- Trigger function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to all tables with updated_at
CREATE TRIGGER update_customers_updated_at
  BEFORE UPDATE ON natbolt.customers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_unified_apps_updated_at
  BEFORE UPDATE ON natbolt.unified_garage_applications
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_garage_owners_updated_at
  BEFORE UPDATE ON natbolt.garage_owner_users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_garages_updated_at
  BEFORE UPDATE ON natbolt.garages
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_garage_kyc_updated_at
  BEFORE UPDATE ON natbolt.garage_kyc
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_bank_accounts_updated_at
  BEFORE UPDATE ON natbolt.garage_bank_accounts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


CREATE TRIGGER update_bookings_updated_at
  BEFORE UPDATE ON natbolt.bookings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  
-- Trigger to record booking status changes
CREATE OR REPLACE FUNCTION record_booking_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO natbolt.booking_status_history (booking_id, old_status, new_status, changed_by)
    VALUES (NEW.booking_id, OLD.status, NEW.status,
            COALESCE(current_setting('app.user_id', true)::BIGINT, NULL));
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER track_booking_status_changes
  AFTER UPDATE ON natbolt.bookings
  FOR EACH ROW EXECUTE FUNCTION record_booking_status_change();

-- ============================================================================
-- SECTION 14: RPC FUNCTION - ATOMIC GARAGE APPROVAL
-- ============================================================================

CREATE OR REPLACE FUNCTION natbolt.approve_garage_application_atomic(
  application_id BIGINT,
  reviewed_by TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  app_data natbolt.unified_garage_applications%ROWTYPE;
  new_owner_id BIGINT;
  new_garage_id BIGINT;
  result JSONB;
BEGIN
  -- 1. Fetch application data
  SELECT * INTO app_data
  FROM natbolt.unified_garage_applications
  WHERE id = application_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Application not found: %', application_id;
  END IF;

  -- 2. Create garage_owner_users
  INSERT INTO natbolt.garage_owner_users (
    owner_full_name,
    mobile_number,
    email_address,
    owner_status
  ) VALUES (
    app_data.owner_full_name,
    app_data.owner_mobile_number,
    app_data.owner_email_address,
    'approved'
  ) RETURNING id INTO new_owner_id;

  -- 3. Create garages record
  INSERT INTO natbolt.garages (
    owner_user_id,
    garage_name,
    tagline,
    description,
    address,
    address_line1,
    address_line2,
    city,
    state,
    pincode,
    latitude,
    longitude,
    location_accuracy_m,
    mobile_number,
    email_address,
    capacity,
    experience_years,
    mechanics_count,
    vehicle_type,
    doorstep_service_available,
    shop_photo1,
    shop_photo2,
    shop_photo3,
    business_license_no,
    gstin,
    verification_status,
    listing_status,
    is_active,
    approved_at
  ) VALUES (
    new_owner_id,
    app_data.garage_name,
    app_data.tagline,
    app_data.description,
    CONCAT_WS(', ',
      app_data.address_line1,
      app_data.address_line2,
      app_data.city,
      app_data.state,
      app_data.pincode
    ),
    app_data.address_line1,
    app_data.address_line2,
    app_data.city,
    app_data.state,
    app_data.pincode,
    app_data.latitude,
    app_data.longitude,
    app_data.location_accuracy_m,
    app_data.owner_mobile_number,
    app_data.owner_email_address,
    app_data.capacity,
    app_data.experience_years,
    app_data.mechanics_count,
    app_data.vehicle_type,
    app_data.doorstep_service_available,
    app_data.shop_photo1,
    app_data.shop_photo2,
    app_data.shop_photo3,
    app_data.business_license_no,
    app_data.gstin,
    'approved',
    'published',
    true,
    now()
  ) RETURNING id INTO new_garage_id;

  -- 4. Create garage_kyc record (with hashed sensitive data)
  INSERT INTO natbolt.garage_kyc (
    garage_id,
    business_license_no,
    business_license_url,
    driving_license_no,
    driving_license_url,
    aadhar_card_no,
    aadhar_card_url,
    pan_card_no,
    pan_card_url,
    gstin,
    gst_certificate_url,
    terms_accepted,
    terms_accepted_at
  ) VALUES (
    new_garage_id,
    app_data.business_license_no,
    app_data.business_license_url,
    encode(digest(app_data.driving_license_no, 'sha256'), 'hex'),
    app_data.driving_license_url,
    encode(digest(app_data.aadhar_card_no, 'sha256'), 'hex'),
    app_data.aadhar_card_url,
    CASE
      WHEN app_data.pan_card_no IS NOT NULL THEN
        encode(digest(app_data.pan_card_no, 'sha256'), 'hex')
      ELSE NULL
    END,
    app_data.pan_card_url,
    app_data.gstin,
    app_data.gst_certificate_url,
    true,
    now()
  );

  -- 5. Create garage_bank_accounts
  IF app_data.bank_account_number IS NOT NULL THEN
    INSERT INTO natbolt.garage_bank_accounts (
      garage_id,
      account_holder_name,
      account_number,
      ifsc_code,
      branch_name,
      passbook_url
    ) VALUES (
      new_garage_id,
      app_data.bank_account_holder_name,
      app_data.bank_account_number, -- Should be encrypted before calling this
      app_data.bank_ifsc_code,
      app_data.bank_branch_name,
      app_data.bank_passbook_url
    );
  END IF;

  -- 6. Create garage_opening_hours (normalize JSONB)
  INSERT INTO natbolt.garage_opening_hours (garage_id, weekday, open_time, close_time, is_closed)
  SELECT
    new_garage_id,
    CASE day_name
      WHEN 'Monday' THEN 1
      WHEN 'Tuesday' THEN 2
      WHEN 'Wednesday' THEN 3
      WHEN 'Thursday' THEN 4
      WHEN 'Friday' THEN 5
      WHEN 'Saturday' THEN 6
      WHEN 'Sunday' THEN 0
    END,
    (day_data->>'openTime')::TIME,
    (day_data->>'closeTime')::TIME,
    NOT (day_data->>'isOpen')::BOOLEAN
  FROM jsonb_each(app_data.opening_hours) AS t(day_name, day_data);

  -- 7. Create garage_services (normalize JSONB)
  INSERT INTO natbolt.garage_services (garage_id, service_id, custom_price)
  SELECT
    new_garage_id,
    service_item->>'serviceId',
    (service_item->>'price')::NUMERIC
  FROM jsonb_array_elements(app_data.services_pricing) AS service_item;

  -- 8. Create garage_brands (normalize JSONB array)
  INSERT INTO natbolt.garage_brands (garage_id, brand_name)
  SELECT
    new_garage_id,
    brand_name::TEXT
  FROM jsonb_array_elements_text(app_data.supported_brands) AS brand_name;

  -- 9. Create garage_specializations (normalize JSONB array)
  INSERT INTO natbolt.garage_specializations (garage_id, specialization_name)
  SELECT
    new_garage_id,
    spec_name::TEXT
  FROM jsonb_array_elements_text(app_data.specializations) AS spec_name;

  -- 10. Update application status
  UPDATE natbolt.unified_garage_applications
  SET
    application_status = 'approved',
    reviewed_at = now(),
    reviewed_by = natbolt.approve_garage_application_atomic.reviewed_by,
    review_notes = 'Approved and garage created successfully'
  WHERE id = application_id;

  -- Return success result
  result := jsonb_build_object(
    'success', true,
    'garage_id', new_garage_id,
    'owner_id', new_owner_id
  );

  RETURN result;

EXCEPTION WHEN OTHERS THEN
  RAISE EXCEPTION 'Approval failed: %', SQLERRM;
END;
$$;

-- ============================================================================
-- SECTION 15: ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on sensitive tables
ALTER TABLE natbolt.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE natbolt.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE natbolt.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE natbolt.unified_garage_applications ENABLE ROW LEVEL SECURITY;

-- Bookings policies
CREATE POLICY "Admin users can view all bookings" ON natbolt.bookings
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM natbolt.admin_users
      WHERE user_id = current_setting('app.user_id', true)::BIGINT
    )
  );

CREATE POLICY "Admin users can update bookings" ON natbolt.bookings
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM natbolt.admin_users
      WHERE user_id = current_setting('app.user_id', true)::BIGINT
    )
  );

-- Customers policies
CREATE POLICY "Admin users can view all customers" ON natbolt.customers
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM natbolt.admin_users
      WHERE user_id = current_setting('app.user_id', true)::BIGINT
    )
  );

-- Garage applications policies
CREATE POLICY "Admins can read all applications" ON natbolt.unified_garage_applications
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM natbolt.admin_users
      WHERE user_id = current_setting('app.user_id', true)::BIGINT
    )
  );

CREATE POLICY "Admins can update applications" ON natbolt.unified_garage_applications
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM natbolt.admin_users
      WHERE user_id = current_setting('app.user_id', true)::BIGINT
    )
  );

CREATE POLICY "Anyone can insert applications" ON natbolt.unified_garage_applications
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

-- ============================================================================
-- SECTION 16: UTILITY FUNCTIONS
-- ============================================================================

-- Function to cleanup old approved applications (remove sensitive data)
CREATE OR REPLACE FUNCTION natbolt.cleanup_old_approved_applications()
RETURNS void AS $$
BEGIN
  UPDATE natbolt.unified_garage_applications
  SET
    driving_license_no = NULL,
    driving_license_url = NULL,
    aadhar_card_no = NULL,
    aadhar_card_url = NULL,
    pan_card_no = NULL,
    pan_card_url = NULL,
    bank_account_number = NULL,
    bank_passbook_url = NULL
  WHERE
    application_status = 'approved' AND
    reviewed_at < NOW() - INTERVAL '90 days';
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- END OF SCHEMA
-- ============================================================================

-- Notes:
-- 1. All sensitive data (Aadhar, PAN, DL) should be hashed with SHA-256
-- 2. Bank account numbers should be encrypted before storage
-- 3. Run scheduled cleanup for old applications
-- 4. Set up proper authentication with Supabase Auth or similar
-- 5. Configure RLS policies based on your auth system
-- 6. Add appropriate monitoring and logging
