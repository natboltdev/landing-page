-- ============================================================================
-- Expose natbolt schema tables to public schema via views
-- ============================================================================
-- Run this AFTER running natbolt_optimized_schema.sql and fix_admin_users_auth.sql
-- This creates views in the public schema that point to natbolt schema tables
-- This is necessary because Supabase PostgREST only exposes the public schema by default
-- ============================================================================

-- Create views in public schema for all natbolt tables

-- Admin users view
CREATE OR REPLACE VIEW public.admin_users AS
SELECT * FROM natbolt.admin_users;

-- Customers view
CREATE OR REPLACE VIEW public.customers AS
SELECT * FROM natbolt.customers;

-- Vehicles view
CREATE OR REPLACE VIEW public.vehicles AS
SELECT * FROM natbolt.vehicles;

-- Bookings view
CREATE OR REPLACE VIEW public.bookings AS
SELECT * FROM natbolt.bookings;

-- Booking status history view
CREATE OR REPLACE VIEW public.booking_status_history AS
SELECT * FROM natbolt.booking_status_history;

-- Daily analytics view
CREATE OR REPLACE VIEW public.daily_analytics AS
SELECT * FROM natbolt.daily_analytics;

-- Service catalog view
CREATE OR REPLACE VIEW public.service_catalog AS
SELECT * FROM natbolt.service_catalog;

-- Unified garage applications view (UPDATABLE)
CREATE OR REPLACE VIEW public.unified_garage_applications AS
SELECT * FROM natbolt.unified_garage_applications;

-- Make unified_garage_applications view updatable
CREATE OR REPLACE RULE unified_garage_applications_insert AS
  ON INSERT TO public.unified_garage_applications
  DO INSTEAD
  INSERT INTO natbolt.unified_garage_applications VALUES (NEW.*);

CREATE OR REPLACE RULE unified_garage_applications_update AS
  ON UPDATE TO public.unified_garage_applications
  DO INSTEAD
  UPDATE natbolt.unified_garage_applications
  SET
    owner_full_name = NEW.owner_full_name,
    owner_mobile_number = NEW.owner_mobile_number,
    owner_email_address = NEW.owner_email_address,
    garage_name = NEW.garage_name,
    tagline = NEW.tagline,
    description = NEW.description,
    address_line1 = NEW.address_line1,
    address_line2 = NEW.address_line2,
    city = NEW.city,
    state = NEW.state,
    pincode = NEW.pincode,
    latitude = NEW.latitude,
    longitude = NEW.longitude,
    location_accuracy_m = NEW.location_accuracy_m,
    capacity = NEW.capacity,
    experience_years = NEW.experience_years,
    mechanics_count = NEW.mechanics_count,
    average_rating = NEW.average_rating,
    doorstep_service_available = NEW.doorstep_service_available,
    opening_hours = NEW.opening_hours,
    services_pricing = NEW.services_pricing,
    supported_brands = NEW.supported_brands,
    vehicle_type = NEW.vehicle_type,
    specializations = NEW.specializations,
    business_license_no = NEW.business_license_no,
    business_license_url = NEW.business_license_url,
    driving_license_no = NEW.driving_license_no,
    driving_license_url = NEW.driving_license_url,
    aadhar_card_no = NEW.aadhar_card_no,
    aadhar_card_url = NEW.aadhar_card_url,
    pan_card_no = NEW.pan_card_no,
    pan_card_url = NEW.pan_card_url,
    gstin = NEW.gstin,
    gst_certificate_url = NEW.gst_certificate_url,
    shop_photo1 = NEW.shop_photo1,
    shop_photo2 = NEW.shop_photo2,
    shop_photo3 = NEW.shop_photo3,
    bank_account_holder_name = NEW.bank_account_holder_name,
    bank_account_number = NEW.bank_account_number,
    bank_ifsc_code = NEW.bank_ifsc_code,
    bank_branch_name = NEW.bank_branch_name,
    bank_passbook_url = NEW.bank_passbook_url,
    application_status = NEW.application_status,
    submitted_at = NEW.submitted_at,
    reviewed_at = NEW.reviewed_at,
    reviewed_by = NEW.reviewed_by,
    review_notes = NEW.review_notes,
    updated_at = NEW.updated_at
  WHERE id = OLD.id;

-- Garage owner users view
CREATE OR REPLACE VIEW public.garage_owner_users AS
SELECT * FROM natbolt.garage_owner_users;

-- Garages view
CREATE OR REPLACE VIEW public.garages AS
SELECT * FROM natbolt.garages;

-- Garage KYC view
CREATE OR REPLACE VIEW public.garage_kyc AS
SELECT * FROM natbolt.garage_kyc;

-- Garage bank accounts view
CREATE OR REPLACE VIEW public.garage_bank_accounts AS
SELECT * FROM natbolt.garage_bank_accounts;

-- Garage opening hours view
CREATE OR REPLACE VIEW public.garage_opening_hours AS
SELECT * FROM natbolt.garage_opening_hours;

-- Garage services view
CREATE OR REPLACE VIEW public.garage_services AS
SELECT * FROM natbolt.garage_services;

-- Garage brands view
CREATE OR REPLACE VIEW public.garage_brands AS
SELECT * FROM natbolt.garage_brands;

-- Garage specializations view
CREATE OR REPLACE VIEW public.garage_specializations AS
SELECT * FROM natbolt.garage_specializations;

-- ============================================================================
-- Enable RLS on public views
-- ============================================================================

-- Note: Views inherit RLS from their underlying tables
-- But we need to ensure the public schema views are accessible

-- Grant permissions to authenticated and anon roles
GRANT SELECT ON public.admin_users TO authenticated, anon;
GRANT SELECT ON public.customers TO authenticated;
GRANT SELECT ON public.vehicles TO authenticated;
GRANT SELECT, UPDATE ON public.bookings TO authenticated;
GRANT SELECT ON public.booking_status_history TO authenticated;
GRANT SELECT ON public.daily_analytics TO authenticated;
GRANT SELECT ON public.service_catalog TO authenticated, anon;
GRANT SELECT, INSERT, UPDATE ON public.unified_garage_applications TO authenticated, anon;
GRANT SELECT ON public.garage_owner_users TO authenticated;
GRANT SELECT ON public.garages TO authenticated, anon;
GRANT SELECT ON public.garage_kyc TO authenticated;
GRANT SELECT ON public.garage_bank_accounts TO authenticated;
GRANT SELECT ON public.garage_opening_hours TO authenticated, anon;
GRANT SELECT ON public.garage_services TO authenticated, anon;
GRANT SELECT ON public.garage_brands TO authenticated, anon;
GRANT SELECT ON public.garage_specializations TO authenticated, anon;

-- ============================================================================
-- Create wrapper function for approve_garage_application_atomic in public schema
-- ============================================================================

CREATE OR REPLACE FUNCTION public.approve_garage_application_atomic(
  application_id BIGINT,
  reviewed_by TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN natbolt.approve_garage_application_atomic(application_id, reviewed_by);
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.approve_garage_application_atomic(BIGINT, TEXT) TO authenticated;

-- ============================================================================
-- Done!
-- ============================================================================
