#!/bin/bash

# ============================================
# SUPABASE TO POSTGRESQL MIGRATION SCRIPT
# ============================================

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Database configuration
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_USER="${DB_USER:-postgres}"
DB_NAME="${DB_NAME:-kaleamwash}"
SUPABASE_DUMP_FILE="${1:-supabase_dump.sql}"

echo -e "${GREEN}============================================${NC}"
echo -e "${GREEN}Supabase to PostgreSQL Migration Script${NC}"
echo -e "${GREEN}============================================${NC}"
echo ""

# Check if dump file exists
if [ ! -f "$SUPABASE_DUMP_FILE" ]; then
    echo -e "${RED}Error: Dump file '$SUPABASE_DUMP_FILE' not found!${NC}"
    echo ""
    echo "Usage: $0 [path_to_supabase_dump.sql]"
    echo ""
    echo "To export from Supabase:"
    echo "  pg_dump -h [supabase-host] -U postgres -d postgres -f supabase_dump.sql"
    echo ""
    exit 1
fi

echo -e "${YELLOW}Step 1: Cleaning Supabase dump...${NC}"

# Create a cleaned version of the dump
CLEANED_DUMP="cleaned_supabase_dump.sql"

# Remove Supabase-specific content
cat "$SUPABASE_DUMP_FILE" | \
    grep -v "CREATE POLICY" | \
    grep -v "ALTER TABLE.*ENABLE ROW LEVEL SECURITY" | \
    grep -v "CREATE TRIGGER.*_audit" | \
    grep -v "CREATE FUNCTION.*_audit" | \
    grep -v "auth\." | \
    grep -v "storage\." | \
    grep -v "supabase_functions\." | \
    grep -v "CREATE EXTENSION IF NOT EXISTS.*uuid" | \
    grep -v "CREATE EXTENSION IF NOT EXISTS.*pgcrypto" | \
    sed 's/auth\.users/users/g' | \
    sed 's/public\.//g' > "$CLEANED_DUMP"

echo -e "${GREEN}✓ Cleaned dump created: $CLEANED_DUMP${NC}"
echo ""

# Ask for confirmation
read -p "Do you want to import the cleaned dump into PostgreSQL? (y/N): " -n 1 -r
echo ""
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${YELLOW}Migration cancelled.${NC}"
    exit 0
fi

echo -e "${YELLOW}Step 2: Importing cleaned dump into PostgreSQL...${NC}"

# Import the cleaned dump
PGPASSWORD="${DB_PASS:-password}" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f "$CLEANED_DUMP" 2>&1 | tee migration.log

if [ ${PIPESTATUS[0]} -eq 0 ]; then
    echo -e "${GREEN}✓ Import completed successfully!${NC}"
else
    echo -e "${RED}✗ Import failed. Check migration.log for details.${NC}"
    exit 1
fi

echo ""
echo -e "${YELLOW}Step 3: Verifying data...${NC}"

# Run verification queries
PGPASSWORD="${DB_PASS:-password}" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" <<EOF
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
EOF

echo ""
echo -e "${GREEN}============================================${NC}"
echo -e "${GREEN}Migration completed!${NC}"
echo -e "${GREEN}============================================${NC}"
echo ""
echo "Next steps:"
echo "1. Restart your NestJS backend server"
echo "2. Verify all data is accessible through the API"
echo "3. Test the frontend connection"

