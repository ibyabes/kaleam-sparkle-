-- ============================================
-- SUPABASE TO POSTGRESQL MIGRATION SCRIPT
-- ============================================
-- This script helps migrate data from Supabase to the new PostgreSQL database
-- 
-- USAGE:
-- 1. Export your Supabase database using pg_dump
-- 2. Clean the dump (remove RLS, auth tables, etc.)
-- 3. Run this script to import the cleaned data
--
-- ============================================

-- Step 1: Disable foreign key checks temporarily (if needed)
SET session_replication_role = 'replica';

-- Step 2: Import your cleaned Supabase dump here
-- The cleaned dump should include:
--   - customers table and data
--   - vehicles table and data
--   - services table and data
--   - service_groups table and data
--   - work_orders table and data
--   - work_order_items table and data
--   - invoices table and data
--   - invoice_items table and data
--   - payments table and data
--   - loyalty_programs table and data
--   - loyalty_cards table and data
--   - loyalty_transactions table and data
--   - expenses table and data
--   - expense_categories table and data
--   - accounts table and data (if you want to keep old accounts)
--   - journal_entries table and data (if you want to keep old entries)
--   - ledger_entries table and data (if you want to keep old entries)

-- Step 3: Map old Supabase columns to new schema
-- Example mappings (adjust based on your actual schema):

-- Customers mapping
-- Old: id, name, phone, email, address, notes, organization_id, created_at, updated_at
-- New: id, full_name, phone, email, address, notes, organization_id, is_active, created_at, updated_at

-- Work Orders mapping
-- Old: id, work_order_number, customer_id, vehicle_id, organization_id, status, description, notes, total_amount, tax_amount, grand_total, created_at, updated_at
-- New: id, work_order_number, customer_id, vehicle_id, organization_id, status, description, notes, total_amount, tax_amount, grand_total, created_at, updated_at

-- Invoices mapping
-- Old: id, invoice_number, work_order_id, customer_id, organization_id, subtotal, tax_amount, total_amount, status, notes, created_at, updated_at
-- New: id, invoice_number, work_order_id, customer_id, organization_id, subtotal, tax_amount, total, paid_amount, due_amount, status, notes, created_at, updated_at

-- ============================================
-- DATA TRANSFORMATION QUERIES
-- ============================================

-- If you need to transform data during migration, use these examples:

-- Update customers to add full_name if it doesn't exist
-- UPDATE customers SET full_name = COALESCE(full_name, name) WHERE full_name IS NULL;

-- Update invoices to add paid_amount and due_amount
-- UPDATE invoices SET paid_amount = 0, due_amount = total WHERE paid_amount IS NULL;

-- Map old status values to new enum values if needed
-- UPDATE work_orders SET status = 'pending' WHERE status = 'waiting';
-- UPDATE work_orders SET status = 'in_progress' WHERE status = 'active';

-- ============================================
-- RE-ENABLE CONSTRAINTS
-- ============================================

SET session_replication_role = 'origin';

-- ============================================
-- VERIFICATION QUERIES
-- ============================================

-- Run these queries to verify the migration:

-- SELECT COUNT(*) as customer_count FROM customers;
-- SELECT COUNT(*) as vehicle_count FROM vehicles;
-- SELECT COUNT(*) as work_order_count FROM work_orders;
-- SELECT COUNT(*) as invoice_count FROM invoices;
-- SELECT COUNT(*) as payment_count FROM payments;
-- SELECT COUNT(*) as loyalty_card_count FROM loyalty_cards;

-- ============================================
-- NOTES
-- ============================================
-- 1. Make sure to backup your database before running this migration
-- 2. Test the migration on a copy of your database first
-- 3. Update any foreign key constraints if column names changed
-- 4. Verify all relationships are maintained
-- 5. Check that all enum values match the new schema

