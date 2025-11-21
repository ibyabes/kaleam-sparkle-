# Supabase to PostgreSQL Migration Guide

This guide will help you migrate your existing Supabase data to the new PostgreSQL database.

## Prerequisites

- PostgreSQL installed and running on localhost:5432
- Access to your Supabase project
- `pg_dump` and `psql` command-line tools installed

## Step 1: Export Supabase Database

### Option A: Using Supabase Dashboard

1. Go to your Supabase project dashboard
2. Navigate to **Settings** → **Database**
3. Click **Download backup** or use the SQL Editor to export

### Option B: Using pg_dump (Recommended)

```bash
# Get your Supabase connection string from the dashboard
# Format: postgresql://postgres:[PASSWORD]@[HOST]:[PORT]/postgres

pg_dump -h [SUPABASE_HOST] \
        -U postgres \
        -d postgres \
        -F p \
        -f supabase_dump.sql \
        --no-owner \
        --no-acl
```

Replace:
- `[SUPABASE_HOST]` with your Supabase host (e.g., `db.xxxxx.supabase.co`)
- You'll be prompted for the password

## Step 2: Clean the Dump

The migration script will automatically clean the dump, but you can also do it manually:

### Remove Supabase-specific content:

1. **RLS Policies**: Remove all `CREATE POLICY` statements
2. **Auth Tables**: Remove `auth.*` tables (we use JWT auth now)
3. **Storage Tables**: Remove `storage.*` tables
4. **Triggers**: Remove Supabase audit triggers
5. **Extensions**: Keep only essential extensions

### Manual cleaning example:

```bash
# Remove RLS policies
sed -i '' '/CREATE POLICY/d' supabase_dump.sql

# Remove auth schema references
sed -i '' '/auth\./d' supabase_dump.sql

# Remove storage schema
sed -i '' '/storage\./d' supabase_dump.sql
```

## Step 3: Run the Migration Script

```bash
cd kaleam-backend/api
./migrate-supabase.sh supabase_dump.sql
```

Or manually:

```bash
# Clean the dump
cat supabase_dump.sql | \
    grep -v "CREATE POLICY" | \
    grep -v "ALTER TABLE.*ENABLE ROW LEVEL SECURITY" | \
    grep -v "auth\." | \
    grep -v "storage\." > cleaned_dump.sql

# Import into PostgreSQL
psql -h localhost -U postgres -d kaleamwash -f cleaned_dump.sql
```

## Step 4: Data Transformation

After importing, you may need to transform data to match the new schema:

### Update Customers

```sql
-- Add full_name if missing
UPDATE customers 
SET full_name = COALESCE(full_name, name) 
WHERE full_name IS NULL;

-- Add is_active if missing
UPDATE customers 
SET is_active = true 
WHERE is_active IS NULL;
```

### Update Invoices

```sql
-- Add paid_amount and due_amount
UPDATE invoices 
SET paid_amount = COALESCE(paid_amount, 0),
    due_amount = COALESCE(total, total_amount, 0) - COALESCE(paid_amount, 0)
WHERE paid_amount IS NULL;
```

### Map Status Values

```sql
-- Map old status values to new enum values
UPDATE work_orders 
SET status = 'pending' 
WHERE status = 'waiting';

UPDATE invoices 
SET status = 'pending' 
WHERE status = 'unpaid';
```

## Step 5: Verify Migration

Run these queries to verify data:

```sql
SELECT 
    'customers' as table_name, COUNT(*) as count FROM customers
UNION ALL
SELECT 'vehicles', COUNT(*) FROM vehicles
UNION ALL
SELECT 'work_orders', COUNT(*) FROM work_orders
UNION ALL
SELECT 'invoices', COUNT(*) FROM invoices
UNION ALL
SELECT 'payments', COUNT(*) FROM payments
UNION ALL
SELECT 'loyalty_cards', COUNT(*) FROM loyalty_cards;
```

## Step 6: Restart Backend

After migration, restart the NestJS backend:

```bash
cd kaleam-backend/api
npm run start:dev
```

The backend will automatically sync the schema using TypeORM.

## Step 7: Test the Migration

1. **Start the backend**: `cd kaleam-backend/api && npm run start:dev`
2. **Start the frontend**: `npm run dev`
3. **Test login**: Use existing user credentials
4. **Verify data**: Check dashboard, customers, work orders, etc.

## Troubleshooting

### Foreign Key Errors

If you get foreign key errors, temporarily disable constraints:

```sql
SET session_replication_role = 'replica';
-- Import your data
SET session_replication_role = 'origin';
```

### Column Mismatch Errors

Check the schema differences and update the migration script accordingly.

### Enum Value Errors

Make sure all enum values match the new schema. Check:
- `WorkOrderStatus` enum
- `InvoiceStatus` enum
- `PaymentMethod` enum
- `ApprovalStatus` enum

## Important Notes

1. **Backup First**: Always backup your database before migration
2. **Test on Copy**: Test the migration on a copy of your database first
3. **Schema Differences**: The new schema may have different column names/types
4. **Relationships**: Verify all foreign key relationships are maintained
5. **Users**: You'll need to recreate users through the new auth system

## Schema Mapping Reference

| Old (Supabase) | New (NestJS) | Notes |
|----------------|--------------|-------|
| `customers.name` | `customers.full_name` | Column renamed |
| `invoices.total_amount` | `invoices.total` | Column renamed |
| `invoices.paid_amount` | `invoices.paid_amount` | New column (default 0) |
| `invoices.due_amount` | `invoices.due_amount` | New column (calculated) |
| `work_orders.status` | `work_orders.status` | Enum values may differ |

## Next Steps

After successful migration:

1. ✅ Verify all data is accessible
2. ✅ Test API endpoints
3. ✅ Test frontend connection
4. ✅ Update user passwords (if needed)
5. ✅ Test all workflows (work orders, invoices, payments, etc.)

