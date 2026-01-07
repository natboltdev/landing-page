# Garage Onboarding Form - Complete Guide

## Overview
The Garage Onboarding Form is a comprehensive 5-page wizard that allows admins and super admins to onboard new garages into the NatBolt platform. Once submitted, applications go through an approval workflow.

## Features Implemented

### ✅ 1. Multi-Page Form with Navigation
- **5 Pages**: Owner Info → Business Info → Services → KYC Documents → Bank Details
- **Next/Previous Buttons**: Navigate between pages (no "Submit" until last page)
- **Progress Tracking**: Tab interface shows current page
- **Cancel Button**: Available on all pages to return to dashboard

### ✅ 2. Database-Driven Brands & Specializations
- **Brands**: Fetched from `garage_brands` table
- **Specializations**: Fetched from `garage_specializations` table
- **Smart UI**: Shows dropdown if data exists in database, otherwise shows text input
- **Dynamic Add/Remove**: Tag-based interface for multiple selections

### ✅ 3. File Upload System
- **Business License**: Upload document (image or PDF)
- **Shop Photos**: Upload 3 photos with live preview
- **Storage**: Files stored in Supabase Storage (`garage-documents` bucket)
- **Visual Feedback**: Shows "✓ Uploaded" when file upload succeeds
- **Image Preview**: Displays uploaded shop photos below upload button

### ✅ 4. Simplified KYC Section
- **Required Now**: Business License No. + Document upload
- **Shop Photos**: 3 photo uploads with previews
- **Removed**: Aadhar, PAN, DL, GSTIN, GST Certificate (can add later)

### ✅ 5. Simplified Bank Details
- **Removed**: Passbook URL (not needed)
- **Fields**: Account Holder Name, Account Number, IFSC Code, Branch Name

## Setup Instructions

### Step 1: Create Storage Bucket
Run this SQL in Supabase SQL Editor:
```bash
# Open the file and copy contents
cat create_storage_bucket.sql
```

Or manually create bucket:
1. Go to Supabase Dashboard → Storage
2. Create new bucket: `garage-documents`
3. Make it **Public**
4. Set policies (see `create_storage_bucket.sql`)

### Step 2: Verify Schema
Ensure these tables exist:
- `natbolt.unified_garage_applications` (for submissions)
- `natbolt.garage_brands` (for brand dropdown)
- `natbolt.garage_specializations` (for specialization dropdown)

### Step 3: Seed Data (Optional)
If `garage_brands` and `garage_specializations` tables are empty, you can manually add some default values or they'll use text input instead.

Example SQL:
```sql
-- Add to an existing garage (after approval) or manually insert
INSERT INTO natbolt.garage_brands (garage_id, brand_name)
VALUES
  (1, 'Honda'),
  (1, 'TVS'),
  (1, 'Bajaj'),
  (1, 'Hero'),
  (1, 'Yamaha');

INSERT INTO natbolt.garage_specializations (garage_id, specialization_name)
VALUES
  (1, 'Engine Repair'),
  (1, 'General Service'),
  (1, 'Electrical Work'),
  (1, 'Body Work'),
  (1, 'Transmission Repair');
```

## How to Use

### For Admins:
1. **Navigate**: Go to Admin Panel → Garage Onboarding
2. **Fill Page 1** (Owner Info): Name, mobile, email → Click "Next"
3. **Fill Page 2** (Business Info): Garage details, address, capacity → Click "Next"
4. **Fill Page 3** (Services): Opening hours, pricing, brands, specializations → Click "Next"
5. **Fill Page 4** (KYC): Business license no., upload document, upload 3 shop photos → Click "Next"
6. **Fill Page 5** (Bank): Bank account details → Click "Submit Application"

### For Super Admins (Approval):
1. **Navigate**: Go to Admin Panel → Garage Approvals
2. **Review**: Click on pending application
3. **Approve/Reject**: Review all tabs and click "Approve" or "Reject"
4. **Result**: Approved garages are automatically created with normalized data

## Form Pages Breakdown

### Page 1: Owner Information
- Owner Full Name (required)
- Mobile Number (required)
- Email Address

### Page 2: Business Information
- Garage Name (required)
- Tagline
- Description
- Address (Line 1, Line 2, City, State, Pincode - required)
- Capacity (bikes/day - required)
- Experience (years - required)
- Number of Mechanics (required)
- Vehicle Type (dropdown: Petrol/Electric/CNG - required)
- Doorstep Service Available (checkbox)

### Page 3: Services & Operations
- **Opening Hours**: 7-day schedule with open/close times
- **Services Pricing**: General, Tyre, Battery services with pricing
- **Supported Brands**: Multi-select from database or manual entry
- **Specializations**: Multi-select from database or manual entry

### Page 4: KYC Documents
- Business License No.
- Business License Document Upload
- Shop Photo 1 Upload (with preview)
- Shop Photo 2 Upload (with preview)
- Shop Photo 3 Upload (with preview)

### Page 5: Bank Details
- Account Holder Name
- Account Number
- IFSC Code
- Branch Name

## File Upload Details

### Supported Formats:
- **Business License**: Images (jpg, png, etc.) or PDF
- **Shop Photos**: Images only (jpg, png, etc.)

### Storage Location:
- Bucket: `garage-documents`
- Path: `garage_documents/{timestamp}_{random}.{ext}`
- Access: Public (for display in app)

### Upload Flow:
1. User clicks "Choose File" button
2. File picker opens
3. User selects file
4. File uploads to Supabase Storage
5. Public URL is saved to form state
6. Success indicator shows "✓ Uploaded"
7. For photos, preview image displays

## Database Schema

### Submission Table: `unified_garage_applications`
All form data is saved to this table with `application_status = 'pending'`.

Key fields:
```sql
- owner_full_name, owner_mobile_number, owner_email_address
- garage_name, tagline, description
- address_line1, address_line2, city, state, pincode
- capacity, experience_years, mechanics_count
- vehicle_type (ENUM: 'petrol', 'electric', 'cng')
- opening_hours (JSONB)
- services_pricing (JSONB)
- supported_brands (JSONB array)
- specializations (JSONB array)
- business_license_no, business_license_url
- shop_photo1, shop_photo2, shop_photo3
- bank_account_holder_name, bank_account_number, bank_ifsc_code, bank_branch_name
- application_status ('pending', 'approved', 'rejected')
```

### Reference Tables:
- `garage_brands`: Used for brand dropdown
- `garage_specializations`: Used for specialization dropdown

## Approval Workflow

1. **Admin Submits**: Form data → `unified_garage_applications` (pending)
2. **Super Admin Reviews**: Opens application in Garage Approvals page
3. **Super Admin Approves**: Clicks "Approve" button
4. **Atomic Function Executes**: `approve_garage_application_atomic()`
   - Creates `garage_owner_users` record
   - Creates `garages` record
   - Creates `garage_kyc` record
   - Creates `garage_bank_accounts` record
   - Normalizes `opening_hours` → `garage_opening_hours` table
   - Normalizes `services_pricing` → `garage_services` table
   - Normalizes `supported_brands` → `garage_brands` table
   - Normalizes `specializations` → `garage_specializations` table
   - Updates application status to 'approved'
5. **Result**: Garage is live and available in the system

## UI/UX Features

### Smart Form Navigation
- **First Page**: Shows "Cancel" and "Next" buttons
- **Middle Pages**: Shows "Previous", "Cancel", and "Next" buttons
- **Last Page**: Shows "Previous", "Cancel", and "Submit Application" buttons

### Visual Feedback
- **Tab Highlighting**: Active tab is highlighted
- **Upload Success**: Green checkmark when file uploaded
- **Image Previews**: Shop photos show below upload button
- **Loading States**: Buttons show loading text during submission
- **Error Messages**: Red banner shows errors at top of form

### Responsive Design
- Mobile-friendly layout
- Stacked form fields on small screens
- Flexible button layout
- Touch-friendly upload buttons

## Troubleshooting

### Issue: "Failed to upload file"
**Solution**: Ensure `garage-documents` bucket exists and has correct policies.

### Issue: Brands/Specializations show text input
**Solution**: This is normal if tables are empty. Either seed data or let admins type manually.

### Issue: Form doesn't submit
**Solution**: Check browser console for errors. Ensure all required fields are filled.

### Issue: Images don't preview
**Solution**: Check if uploaded file is an image format and URL is accessible.

## Future Enhancements

### Potential Additions:
- [ ] Add remaining KYC fields (Aadhar, PAN, DL, GSTIN)
- [ ] Add file size validation
- [ ] Add image compression before upload
- [ ] Add drag-and-drop file upload
- [ ] Add bulk upload for multiple garages
- [ ] Add draft save functionality
- [ ] Add form validation before page navigation
- [ ] Add Google Maps integration for address picker

## Technical Stack

- **Frontend**: React 18 + React Router
- **UI**: Custom CSS with responsive design
- **Backend**: Supabase (PostgreSQL + Storage)
- **Storage**: Supabase Storage (S3-compatible)
- **Authentication**: Supabase Auth

## Support

For issues or questions:
1. Check browser console for errors
2. Verify Supabase connection
3. Check storage bucket permissions
4. Review form validation errors

---

**Version**: 1.0
**Last Updated**: January 2026
**Author**: Claude (Anthropic)
