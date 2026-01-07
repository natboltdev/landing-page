-- ============================================================================
-- Create Supabase Storage Bucket for Garage Documents
-- ============================================================================
-- Run this in Supabase SQL Editor to create storage bucket
-- ============================================================================

-- Create storage bucket for garage documents
INSERT INTO storage.buckets (id, name, public)
VALUES ('garage-documents', 'garage-documents', true)
ON CONFLICT (id) DO NOTHING;

-- Set up storage policies to allow uploads
CREATE POLICY "Allow authenticated users to upload garage documents"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'garage-documents');

CREATE POLICY "Allow public access to garage documents"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'garage-documents');

CREATE POLICY "Allow authenticated users to update their garage documents"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'garage-documents');

CREATE POLICY "Allow authenticated users to delete garage documents"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'garage-documents');
