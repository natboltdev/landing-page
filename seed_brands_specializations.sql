-- ============================================================================
-- Seed Data for Existing Brands & Specializations Tables
-- ============================================================================
-- The tables already exist in natbolt_optimized_schema.sql
-- This file only populates them with seed data
-- ============================================================================

-- Seed Data: Popular Bike Brands (25 brands)
INSERT INTO natbolt.brands (name, display_order) VALUES
  ('Honda', 1),
  ('Hero', 2),
  ('Bajaj', 3),
  ('TVS', 4),
  ('Yamaha', 5),
  ('Royal Enfield', 6),
  ('Suzuki', 7),
  ('KTM', 8),
  ('Kawasaki', 9),
  ('Harley-Davidson', 10),
  ('Ducati', 11),
  ('BMW', 12),
  ('Triumph', 13),
  ('Mahindra', 14),
  ('Jawa', 15),
  ('Benelli', 16),
  ('Aprilia', 17),
  ('Vespa', 18),
  ('Piaggio', 19),
  ('Ola Electric', 20),
  ('Ather', 21),
  ('Revolt', 22),
  ('Simple Energy', 23),
  ('Ultraviolette', 24),
  ('Other', 100)
ON CONFLICT (name) DO NOTHING;

-- Seed Data: Common Specializations (20 specializations)
INSERT INTO natbolt.specializations (name, description, display_order) VALUES
  ('General Service', 'Routine maintenance and oil changes', 1),
  ('Engine Repair', 'Engine diagnostics and repairs', 2),
  ('Electrical Work', 'Electrical system repairs and diagnostics', 3),
  ('Body Work', 'Dent removal, painting, and bodywork', 4),
  ('Transmission Repair', 'Clutch and gearbox repairs', 5),
  ('Brake System', 'Brake repairs and upgrades', 6),
  ('Suspension Tuning', 'Fork and shock absorber services', 7),
  ('Tyre Services', 'Tyre fitting, balancing, and puncture repairs', 8),
  ('Battery Services', 'Battery testing and replacement', 9),
  ('Custom Modifications', 'Performance upgrades and customizations', 10),
  ('Detailing & Wash', 'Professional cleaning and detailing', 11),
  ('Accident Repair', 'Complete accident damage restoration', 12),
  ('Pre-Purchase Inspection', 'Comprehensive vehicle inspection before buying', 13),
  ('Performance Tuning', 'ECU remapping and performance upgrades', 14),
  ('Chain & Sprocket', 'Chain cleaning, lubrication, and replacement', 15),
  ('Carburetor Services', 'Carburetor cleaning and tuning', 16),
  ('Fuel Injection', 'Fuel injection system diagnostics', 17),
  ('Exhaust Services', 'Exhaust repair and upgrades', 18),
  ('Welding Services', 'Frame and component welding', 19),
  ('Restoration', 'Classic bike restoration', 20)
ON CONFLICT (name) DO NOTHING;

-- ============================================================================
-- Grant RLS Permissions (if not already set)
-- ============================================================================

ALTER TABLE natbolt.brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE natbolt.specializations ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read active brands and specializations
CREATE POLICY IF NOT EXISTS "Allow authenticated users to read brands"
  ON natbolt.brands FOR SELECT
  TO authenticated
  USING (is_active = true);

CREATE POLICY IF NOT EXISTS "Allow authenticated users to read specializations"
  ON natbolt.specializations FOR SELECT
  TO authenticated
  USING (is_active = true);

-- Verify data was inserted
SELECT 'Brands inserted:' as info, COUNT(*) as count FROM natbolt.brands;
SELECT 'Specializations inserted:' as info, COUNT(*) as count FROM natbolt.specializations;
