# Quick Start Guide

This guide will help you get the Kaleam Wash application up and running quickly.

## Prerequisites

- ✅ Node.js 18+ installed
- ✅ PostgreSQL 15+ installed and running
- ✅ npm or yarn installed

## Step 1: Environment Setup

### Frontend Environment

The `.env.local` file has been created with:
```
VITE_API_URL=http://localhost:3000
```

### Backend Environment

The backend `.env` file is configured with:
```
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASS=password
DB_NAME=kaleamwash
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=7d
PORT=3000
NODE_ENV=development
```

## Step 2: Database Setup

### Create Database (if not exists)

```bash
psql -h localhost -U postgres -c "CREATE DATABASE kaleamwash;"
```

### Migrate Supabase Data (Optional)

If you have existing Supabase data to migrate:

1. **Export from Supabase**:
   ```bash
   pg_dump -h [SUPABASE_HOST] -U postgres -d postgres -f supabase_dump.sql
   ```

2. **Run migration script**:
   ```bash
   cd kaleam-backend/api
   ./migrate-supabase.sh supabase_dump.sql
   ```

   See `MIGRATION_GUIDE.md` for detailed instructions.

## Step 3: Start Servers

### Option A: Start Both Servers (Recommended)

```bash
./start-all.sh
```

This will start both backend and frontend servers.

### Option B: Start Separately

**Terminal 1 - Backend:**
```bash
./start-backend.sh
# OR
cd kaleam-backend/api
npm run start:dev
```

**Terminal 2 - Frontend:**
```bash
./start-frontend.sh
# OR
npm run dev
```

## Step 4: Verify Setup

### Backend Health Check

```bash
curl http://localhost:3000
```

Expected response: `{"message":"Kaleam Wash API"}`

### Frontend

Open your browser to: `http://localhost:5173`

### Test Login

1. Navigate to the login page
2. Use your existing credentials (if migrated) or create a new account
3. Verify you can access the dashboard

## Step 5: Verify Data Migration (If Applicable)

After migrating Supabase data, verify:

```bash
psql -h localhost -U postgres -d kaleamwash <<EOF
SELECT 
    'customers' as table_name, COUNT(*) as count FROM customers
UNION ALL
SELECT 'vehicles', COUNT(*) FROM vehicles
UNION ALL
SELECT 'work_orders', COUNT(*) FROM work_orders
UNION ALL
SELECT 'invoices', COUNT(*) FROM invoices
UNION ALL
SELECT 'payments', COUNT(*) FROM payments;
EOF
```

## Troubleshooting

### Backend Won't Start

1. **Check PostgreSQL is running**:
   ```bash
   psql -h localhost -U postgres -c "SELECT version();"
   ```

2. **Check database exists**:
   ```bash
   psql -h localhost -U postgres -l | grep kaleamwash
   ```

3. **Check port 3000 is available**:
   ```bash
   lsof -i :3000
   ```

### Frontend Won't Connect to Backend

1. **Verify .env.local exists**:
   ```bash
   cat .env.local
   ```

2. **Check backend is running**:
   ```bash
   curl http://localhost:3000
   ```

3. **Check CORS settings** (backend should allow localhost:5173)

### Database Connection Errors

1. **Verify PostgreSQL credentials** in `kaleam-backend/api/.env`
2. **Check PostgreSQL is running**:
   ```bash
   pg_isready -h localhost -p 5432
   ```
3. **Test connection**:
   ```bash
   psql -h localhost -U postgres -d kaleamwash -c "SELECT 1;"
   ```

## Next Steps

1. ✅ **Create an organization** (if starting fresh)
2. ✅ **Create a user account** via `/auth/register`
3. ✅ **Login and test the dashboard**
4. ✅ **Import or create test data**
5. ✅ **Test all workflows** (work orders, invoices, payments, etc.)

## API Documentation

Once the backend is running, you can:

- View API endpoints in `kaleam-backend/api/postman_collection.json`
- Import the Postman collection to test endpoints
- Check backend logs in `kaleam-backend/backend.log` (if using start-all.sh)

## Development Tips

- **Backend auto-reloads** on file changes (watch mode)
- **Frontend hot-reloads** on file changes
- **TypeORM synchronize** is enabled in development (auto-creates tables)
- **Check logs** for detailed error messages

## Production Deployment

For production:

1. Set `NODE_ENV=production` in backend `.env`
2. Set `synchronize: false` in TypeORM config
3. Run migrations manually
4. Use environment variables for all secrets
5. Enable HTTPS
6. Configure proper CORS settings

---

**Need Help?** Check the detailed `MIGRATION_GUIDE.md` for data migration instructions.
