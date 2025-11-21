# Kaleam Wash - Setup & Backend Migration Guide

**Version:** 1.0.0  
**Date:** 2025  
**Platform:** macOS

---

## Table of Contents

1. [Project Dependencies Analysis](#project-dependencies-analysis)
2. [Local Development Setup (macOS)](#local-development-setup-macos)
3. [Running Without Lovable Cloud](#running-without-lovable-cloud)
4. [Supabase Usage Mapping](#supabase-usage-mapping)
5. [Backend Replacement Strategy](#backend-replacement-strategy)
6. [New Backend Architecture Plan](#new-backend-architecture-plan)

---

## Project Dependencies Analysis

### Core Dependencies

#### Runtime Dependencies (from package.json)

```json
{
  "react": "^18.3.1",
  "react-dom": "^18.3.1",
  "react-router-dom": "^6.30.1",
  "@supabase/supabase-js": "^2.81.1",
  "@tanstack/react-query": "^5.83.0",
  "date-fns": "^3.6.0",
  "framer-motion": "^11.18.2",
  "i18next": "^25.6.2",
  "i18next-browser-languagedetector": "^8.2.0",
  "react-i18next": "^16.3.3",
  "react-hook-form": "^7.61.1",
  "@hookform/resolvers": "^3.10.0",
  "zod": "^3.25.76",
  "recharts": "^2.15.4",
  "sonner": "^1.7.4"
}
```

#### UI Component Libraries (shadcn/ui + Radix UI)

```json
{
  "@radix-ui/react-accordion": "^1.2.11",
  "@radix-ui/react-alert-dialog": "^1.1.14",
  "@radix-ui/react-aspect-ratio": "^1.1.7",
  "@radix-ui/react-avatar": "^1.1.10",
  "@radix-ui/react-checkbox": "^1.3.2",
  "@radix-ui/react-collapsible": "^1.1.11",
  "@radix-ui/react-context-menu": "^2.2.15",
  "@radix-ui/react-dialog": "^1.1.14",
  "@radix-ui/react-dropdown-menu": "^2.1.15",
  "@radix-ui/react-hover-card": "^1.1.14",
  "@radix-ui/react-label": "^2.1.7",
  "@radix-ui/react-menubar": "^1.1.15",
  "@radix-ui/react-navigation-menu": "^1.2.13",
  "@radix-ui/react-popover": "^1.1.14",
  "@radix-ui/react-progress": "^1.1.7",
  "@radix-ui/react-radio-group": "^1.3.7",
  "@radix-ui/react-scroll-area": "^1.2.9",
  "@radix-ui/react-select": "^2.2.5",
  "@radix-ui/react-separator": "^1.1.7",
  "@radix-ui/react-slider": "^1.3.5",
  "@radix-ui/react-slot": "^1.2.3",
  "@radix-ui/react-switch": "^1.2.5",
  "@radix-ui/react-tabs": "^1.1.12",
  "@radix-ui/react-toast": "^1.2.14",
  "@radix-ui/react-toggle": "^1.1.9",
  "@radix-ui/react-toggle-group": "^1.1.10",
  "@radix-ui/react-tooltip": "^1.2.7"
}
```

#### Utility Libraries

```json
{
  "class-variance-authority": "^0.7.1",
  "clsx": "^2.1.1",
  "tailwind-merge": "^2.6.0",
  "tailwindcss-animate": "^1.0.7",
  "cmdk": "^1.1.1",
  "lucide-react": "^0.462.0",
  "next-themes": "^0.3.0",
  "react-day-picker": "^8.10.1",
  "react-international-phone": "^4.6.0",
  "libphonenumber-js": "^1.12.26",
  "react-resizable-panels": "^2.1.9",
  "embla-carousel-react": "^8.6.0",
  "input-otp": "^1.4.2",
  "vaul": "^0.9.9",
  "xlsx": "^0.18.5",
  "@dnd-kit/core": "^6.3.1",
  "@dnd-kit/sortable": "^8.0.0",
  "@dnd-kit/utilities": "^3.2.2"
}
```

#### Development Dependencies

```json
{
  "vite": "^5.4.19",
  "@vitejs/plugin-react-swc": "^3.11.0",
  "typescript": "^5.8.3",
  "@types/react": "^18.3.23",
  "@types/react-dom": "^18.3.7",
  "@types/node": "^22.16.5",
  "tailwindcss": "^3.4.17",
  "@tailwindcss/typography": "^0.5.16",
  "postcss": "^8.5.6",
  "autoprefixer": "^10.4.21",
  "eslint": "^9.32.0",
  "typescript-eslint": "^8.38.0",
  "eslint-plugin-react-hooks": "^5.2.0",
  "eslint-plugin-react-refresh": "^0.4.20",
  "lovable-tagger": "^1.1.11"
}
```

### Complete Dependency List Summary

**Total Dependencies:** 73 runtime + 12 dev = 85 packages

**Key Technology Stack:**
- **Build Tool:** Vite 5.4.19
- **Framework:** React 18.3.1
- **Language:** TypeScript 5.8.3
- **Routing:** React Router DOM 6.30.1
- **State Management:** React Query (TanStack Query) 5.83.0
- **Styling:** Tailwind CSS 3.4.17
- **UI Components:** shadcn/ui (Radix UI primitives)
- **Forms:** React Hook Form 7.61.1 + Zod 3.25.76
- **Backend:** Supabase JS Client 2.81.1
- **i18n:** i18next 25.6.2
- **Charts:** Recharts 2.15.4
- **Animations:** Framer Motion 11.18.2
- **Date Handling:** date-fns 3.6.0

---

## Local Development Setup (macOS)

### Step 1: Install Node.js and npm

**Option A: Using Homebrew (Recommended)**

```bash
# Install Homebrew if not already installed
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install Node.js (includes npm)
brew install node

# Verify installation
node --version  # Should be v18.x or higher
npm --version   # Should be 9.x or higher
```

**Option B: Using nvm (Node Version Manager)**

```bash
# Install nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash

# Restart terminal or source profile
source ~/.zshrc

# Install Node.js LTS
nvm install --lts
nvm use --lts

# Verify installation
node --version
npm --version
```

**Option C: Direct Download**

1. Visit https://nodejs.org/
2. Download macOS installer (LTS version)
3. Run installer and follow prompts
4. Verify: `node --version` and `npm --version`

### Step 2: Install Project Dependencies

```bash
# Navigate to project directory
cd /Users/ibrahimabuyabes/Downloads/kaleam-sparkle-flow-main

# Install all dependencies
npm install

# Alternative: If you prefer using Bun (faster)
# brew install bun
# bun install
```

**Expected Output:**
- Creates `node_modules/` directory
- Installs ~85 packages
- Takes 1-3 minutes depending on internet speed

**Troubleshooting Missing Packages:**

```bash
# Clear npm cache if issues occur
npm cache clean --force

# Delete node_modules and reinstall
rm -rf node_modules package-lock.json
npm install

# If specific package fails, install individually
npm install <package-name> --save
```

### Step 3: Create Environment Variables File

```bash
# Create .env.local file in project root
touch .env.local

# Edit the file (use nano, vim, or your preferred editor)
nano .env.local
```

**Add the following content:**

```env
# Supabase Configuration
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-anon-key-here
VITE_SUPABASE_PROJECT_ID=your-project-id-here
```

**To get Supabase credentials:**

1. **Option A: Use Existing Supabase Project**
   - Go to https://supabase.com/dashboard
   - Select your project
   - Go to Settings → API
   - Copy:
     - `Project URL` → `VITE_SUPABASE_URL`
     - `anon public` key → `VITE_SUPABASE_PUBLISHABLE_KEY`
     - `Project ID` → `VITE_SUPABASE_PROJECT_ID`

2. **Option B: Create New Supabase Project**
   - Sign up at https://supabase.com
   - Create new project
   - Wait for database to initialize (~2 minutes)
   - Copy credentials as above

3. **Option C: Use Local Supabase (Advanced)**
   ```bash
   # Install Supabase CLI
   npm install -g supabase
   
   # Initialize local Supabase
   supabase init
   
   # Start local Supabase
   supabase start
   
   # Use local credentials
   # VITE_SUPABASE_URL=http://localhost:54321
   # VITE_SUPABASE_PUBLISHABLE_KEY=(from supabase start output)
   ```

### Step 4: Run Development Server

```bash
# Start Vite dev server
npm run dev

# Expected output:
# ➜  Local:   http://localhost:8080/
# ➜  Network: http://[your-ip]:8080/
```

**Note:** The project is configured to run on port 8080 (not 5173) as per `vite.config.ts`.

**To change port to 5173:**

Edit `vite.config.ts`:
```typescript
server: {
  host: "::",
  port: 5173,  // Change from 8080 to 5173
},
```

### Step 5: Verify Project Builds Successfully

```bash
# Test production build
npm run build

# Expected output:
# ✓ built in X.XXs
# Creates dist/ directory with production assets

# Preview production build locally
npm run preview
```

### Step 6: Troubleshooting Common Issues

**Issue: Port Already in Use**

```bash
# Find process using port 8080
lsof -ti:8080

# Kill the process
kill -9 $(lsof -ti:8080)

# Or change port in vite.config.ts
```

**Issue: Module Not Found Errors**

```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm cache clean --force
npm install
```

**Issue: TypeScript Errors**

```bash
# Verify TypeScript is installed
npm list typescript

# Reinstall TypeScript if needed
npm install --save-dev typescript@^5.8.3
```

**Issue: Environment Variables Not Loading**

- Ensure file is named `.env.local` (not `.env`)
- Restart dev server after creating/editing `.env.local`
- Variables must start with `VITE_` prefix
- Check for typos in variable names

**Issue: Supabase Connection Errors**

- Verify `.env.local` has correct credentials
- Check Supabase project is active (not paused)
- Verify network connection
- Check browser console for specific error messages

---

## Running Without Lovable Cloud

### Option 1: Use Supabase Directly (Recommended)

This is the simplest approach - use Supabase as your backend without Lovable Cloud.

**Steps:**

1. **Create Supabase Project:**
   ```bash
   # Sign up at https://supabase.com
   # Create new project
   # Wait for initialization
   ```

2. **Set Up Database Schema:**
   ```bash
   # The project has migrations in supabase/migrations/
   # Apply them to your Supabase project
   
   # Option A: Using Supabase Dashboard
   # - Go to SQL Editor
   # - Copy contents of each migration file
   # - Run them in order
   
   # Option B: Using Supabase CLI
   npm install -g supabase
   supabase link --project-ref your-project-ref
   supabase db push
   ```

3. **Configure Storage Buckets:**
   - Go to Storage in Supabase Dashboard
   - Create buckets:
     - `vehicle-photos` (public)
     - `company-logos` (public)
     - `employee-avatars` (public)
     - `expense-receipts` (private)

4. **Set Up Authentication:**
   - Go to Authentication → Providers
   - Enable Email provider
   - Configure email templates if needed

5. **Update Environment Variables:**
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-anon-key
   VITE_SUPABASE_PROJECT_ID=your-project-id
   ```

6. **Run Application:**
   ```bash
   npm run dev
   ```

### Option 2: Mock API with Local Data

For development/testing without any backend:

**Create Mock API Layer:**

1. Create `src/lib/mockApi.ts`:
```typescript
// Mock data and API functions
export const mockApi = {
  auth: {
    signIn: async (email: string, password: string) => {
      // Return mock user
      return { user: { id: '1', email }, session: { access_token: 'mock' } };
    },
    signUp: async (email: string, password: string) => {
      return { user: { id: '1', email }, session: { access_token: 'mock' } };
    },
  },
  // ... other mock functions
};
```

2. Replace Supabase imports conditionally:
```typescript
const API = import.meta.env.VITE_USE_MOCK_API === 'true' 
  ? mockApi 
  : supabase;
```

**Limitations:**
- No real data persistence
- No authentication
- Limited functionality
- Good only for UI development

### Option 3: Local Supabase Instance

Run Supabase locally using Docker:

```bash
# Install Supabase CLI
npm install -g supabase

# Initialize Supabase
supabase init

# Start local Supabase (requires Docker)
supabase start

# This will output:
# API URL: http://localhost:54321
# anon key: (shown in output)
# service_role key: (shown in output)

# Use in .env.local:
# VITE_SUPABASE_URL=http://localhost:54321
# VITE_SUPABASE_PUBLISHABLE_KEY=(anon key from output)
```

**Benefits:**
- Full Supabase functionality locally
- No internet required
- Fast development
- Free

**Requirements:**
- Docker Desktop installed
- ~2GB disk space

---

## Supabase Usage Mapping

### Files Using Supabase Client

#### Direct Supabase Client Imports (39 files)

**Pages (11 files):**
1. `src/pages/Accounts.tsx` - Account management, RPC calls
2. `src/pages/AccountLedger.tsx` - Transaction queries
3. `src/pages/Customers.tsx` - Customer CRUD operations
4. `src/pages/Expenses.tsx` - Expense management, deletions
5. `src/pages/InvoiceDetail.tsx` - Invoice queries
6. `src/pages/InvoiceList.tsx` - Invoice listing, updates
7. `src/pages/Transactions.tsx` - Transaction management, auth checks
8. `src/pages/WorkOrderCreate.tsx` - Work order creation, RPC, storage
9. `src/pages/WorkOrderDetail.tsx` - Work order updates, history
10. `src/pages/WorkOrderList.tsx` - Work order listing, history inserts
11. `src/pages/TechnicianDetail.tsx` - (via hooks)

**Components (18 files):**
1. `src/components/AccountDialog.tsx` - Account inserts
2. `src/components/AccountsTable.tsx` - Account queries
3. `src/components/AddExpenseAccountDialog.tsx` - Account operations
4. `src/components/ApprovalWorkflow.tsx` - Approval queries
5. `src/components/ApproversManagement.tsx` - Approver management, auth
6. `src/components/CompanySettings.tsx` - Organization updates, storage
7. `src/components/DashboardLayout.tsx` - Auth service usage
8. `src/components/EmployeeManagement.tsx` - Employee CRUD, storage, edge functions
9. `src/components/ExpenseDialog.tsx` - Expense creation, storage
10. `src/components/ExpenseFilters.tsx` - Filter queries
11. `src/components/ExpensesPieChart.tsx` - Expense analytics
12. `src/components/InvoiceActionButton.tsx` - Invoice actions, history
13. `src/components/LoyaltyCardsManagement.tsx` - Loyalty card operations
14. `src/components/NotificationBell.tsx` - Notification queries, auth
15. `src/components/PackagesManagement.tsx` - Package management, auth
16. `src/components/PaymentDialog.tsx` - Payment inserts
17. `src/components/PaymentMethodSettings.tsx` - Payment method settings
18. `src/components/ServicesManagement.tsx` - Service management, auth
19. `src/components/SellCardDialog.tsx` - Loyalty card sales
20. `src/components/SubscriptionManagement.tsx` - Subscription queries, auth

**Hooks (10 files):**
1. `src/hooks/useAccountBalances.ts` - Account balance queries
2. `src/hooks/useCurrency.ts` - Currency settings, auth
3. `src/hooks/useCustomerCards.ts` - Customer card queries
4. `src/hooks/useCustomerLoyaltyCards.ts` - Loyalty card queries
5. `src/hooks/useDashboardStats.ts` - Dashboard statistics, real-time subscriptions
6. `src/hooks/useFeatureAccess.ts` - Permission checks
7. `src/hooks/useFinancialStats.ts` - Financial analytics
8. `src/hooks/useProfitStats.ts` - Profit calculations
9. `src/hooks/useTechnicianDetail.ts` - Technician data
10. `src/hooks/useTechnicianStats.ts` - Technician statistics
11. `src/hooks/useWorkOrderStats.ts` - Work order statistics

**Core Files:**
1. `src/integrations/supabase/client.ts` - Supabase client initialization
2. `src/lib/supabase.ts` - Auth service wrapper
3. `src/contexts/AuthContext.tsx` - Auth context using authService

### Supabase API Usage Patterns

#### 1. Database Queries (supabase.from())

**Tables Used:**
- `accounts`
- `customers`
- `expenses`
- `expense_approvals`
- `expense_approvers`
- `invoices`
- `loyalty_card_types`
- `customer_loyalty_cards`
- `loyalty_card_transactions`
- `notifications`
- `organizations`
- `payments`
- `profiles`
- `services`
- `service_groups`
- `transactions`
- `user_roles`
- `vehicles`
- `work_orders`
- `work_order_history`

**Operations:**
- `.select()` - Query data
- `.insert()` - Create records
- `.update()` - Update records
- `.delete()` - Delete records
- `.eq()` - Filter by equality
- `.gte()`, `.lte()` - Range filters
- `.order()` - Sorting
- `.limit()` - Pagination
- `.single()` - Get single record

#### 2. Authentication (supabase.auth)

**Methods Used:**
- `supabase.auth.signUp()` - User registration
- `supabase.auth.signInWithPassword()` - Login
- `supabase.auth.signOut()` - Logout
- `supabase.auth.getSession()` - Get current session
- `supabase.auth.getUser()` - Get current user
- `supabase.auth.onAuthStateChange()` - Auth state listener

**Location:** `src/lib/supabase.ts`, `src/contexts/AuthContext.tsx`

#### 3. Storage (supabase.storage)

**Buckets Used:**
- `vehicle-photos` - Vehicle images
- `company-logos` - Organization logos
- `employee-avatars` - Employee profile pictures
- `expense-receipts` - Expense receipt images

**Operations:**
- `.from(bucket).upload()` - Upload files
- `.from(bucket).remove()` - Delete files
- `.from(bucket).getPublicUrl()` - Get public URL
- `.from(bucket).createSignedUrl()` - Create signed URL

**Files Using Storage:**
- `src/pages/WorkOrderCreate.tsx`
- `src/components/CompanySettings.tsx`
- `src/components/EmployeeManagement.tsx`
- `src/components/ExpenseDialog.tsx`

#### 4. RPC Functions (supabase.rpc())

**Functions Called:**
- `initialize_default_accounts(org_id)` - Initialize chart of accounts
- `generate_work_order_number(org_id)` - Generate work order number
- `use_loyalty_card_service(card_id, wo_id, use_free)` - Process loyalty card usage
- `validate_loyalty_card_usage(card_id, org_id)` - Validate card before use
- `has_feature(org_id, feature_key)` - Check feature access
- `user_can_access_feature(user_id, feature_key, action)` - Check permissions

**Location:**
- `src/pages/Accounts.tsx`
- `src/pages/WorkOrderCreate.tsx`

#### 5. Real-time Subscriptions

**Channels Used:**
- `dashboard-stats` - Dashboard updates
- Various table change listeners

**Example:**
```typescript
const channel = supabase
  .channel("dashboard-stats")
  .on("postgres_changes", {
    event: "*",
    schema: "public",
    table: "work_orders",
  }, () => {
    fetchStats();
  })
  .subscribe();
```

**Location:** `src/hooks/useDashboardStats.ts`

#### 6. Edge Functions

**Functions Used:**
- `create-employee` - Employee creation with auth

**Location:** `src/components/EmployeeManagement.tsx`

**Call Pattern:**
```typescript
fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-employee`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${session.access_token}`
  },
  body: JSON.stringify({ ... })
})
```

---

## Backend Replacement Strategy

### Phase 1: Create API Abstraction Layer

**Goal:** Separate UI from data layer without breaking functionality.

#### Step 1.1: Create API Interface

Create `src/lib/api/types.ts`:

```typescript
// API Response types
export interface ApiResponse<T> {
  data: T | null;
  error: Error | null;
}

// Auth types
export interface AuthUser {
  id: string;
  email: string;
  // ... other user fields
}

export interface AuthSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
}

// API Client interface
export interface ApiClient {
  // Auth
  auth: {
    signUp: (email: string, password: string, userData: any) => Promise<ApiResponse<{ user: AuthUser; session: AuthSession }>>;
    signIn: (email: string, password: string) => Promise<ApiResponse<{ user: AuthUser; session: AuthSession }>>;
    signOut: () => Promise<ApiResponse<void>>;
    getSession: () => Promise<ApiResponse<AuthSession>>;
    getUser: () => Promise<ApiResponse<AuthUser>>;
    onAuthStateChange: (callback: (session: AuthSession | null) => void) => { unsubscribe: () => void };
  };
  
  // Database operations
  from: (table: string) => {
    select: (columns?: string) => QueryBuilder;
    insert: (data: any) => Promise<ApiResponse<any>>;
    update: (data: any) => QueryBuilder;
    delete: () => QueryBuilder;
  };
  
  // Storage
  storage: {
    from: (bucket: string) => {
      upload: (path: string, file: File) => Promise<ApiResponse<any>>;
      remove: (paths: string[]) => Promise<ApiResponse<void>>;
      getPublicUrl: (path: string) => { data: { publicUrl: string } };
      createSignedUrl: (path: string, expiresIn: number) => Promise<ApiResponse<{ signedUrl: string }>>;
    };
  };
  
  // RPC
  rpc: (functionName: string, params?: any) => Promise<ApiResponse<any>>;
  
  // Real-time
  channel: (name: string) => RealtimeChannel;
}

export interface QueryBuilder {
  eq: (column: string, value: any) => QueryBuilder;
  neq: (column: string, value: any) => QueryBuilder;
  gt: (column: string, value: any) => QueryBuilder;
  gte: (column: string, value: any) => QueryBuilder;
  lt: (column: string, value: any) => QueryBuilder;
  lte: (column: string, value: any) => QueryBuilder;
  in: (column: string, values: any[]) => QueryBuilder;
  is: (column: string, value: any) => QueryBuilder;
  like: (column: string, pattern: string) => QueryBuilder;
  ilike: (column: string, pattern: string) => QueryBuilder;
  order: (column: string, options?: { ascending?: boolean }) => QueryBuilder;
  limit: (count: number) => QueryBuilder;
  single: () => Promise<ApiResponse<any>>;
  then: (onfulfilled?: (value: any) => any, onrejected?: (reason: any) => any) => Promise<any>;
}

export interface RealtimeChannel {
  on: (event: string, filter: any, callback: () => void) => RealtimeChannel;
  subscribe: () => RealtimeChannel;
  unsubscribe: () => void;
}
```

#### Step 1.2: Create Supabase Adapter

Create `src/lib/api/supabaseAdapter.ts`:

```typescript
import { supabase } from "@/integrations/supabase/client";
import type { ApiClient } from "./types";

// Wraps Supabase client to match API interface
export const supabaseAdapter: ApiClient = {
  auth: {
    signUp: async (email, password, userData) => {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: userData } });
      return { data: data ? { user: data.user, session: data.session } : null, error };
    },
    signIn: async (email, password) => {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      return { data: data ? { user: data.user, session: data.session } : null, error };
    },
    signOut: async () => {
      const { error } = await supabase.auth.signOut();
      return { data: null, error };
    },
    getSession: async () => {
      const { data, error } = await supabase.auth.getSession();
      return { data: data.session, error };
    },
    getUser: async () => {
      const { data, error } = await supabase.auth.getUser();
      return { data: data.user, error };
    },
    onAuthStateChange: (callback) => {
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        callback(session);
      });
      return { unsubscribe: () => subscription.unsubscribe() };
    },
  },
  from: (table) => ({
    select: (columns) => createQueryBuilder(supabase.from(table).select(columns || "*")),
    insert: async (data) => {
      const { data: result, error } = await supabase.from(table).insert(data);
      return { data: result, error };
    },
    update: (data) => createQueryBuilder(supabase.from(table).update(data)),
    delete: () => createQueryBuilder(supabase.from(table).delete()),
  }),
  storage: {
    from: (bucket) => ({
      upload: async (path, file) => {
        const { data, error } = await supabase.storage.from(bucket).upload(path, file);
        return { data, error };
      },
      remove: async (paths) => {
        const { error } = await supabase.storage.from(bucket).remove(paths);
        return { data: null, error };
      },
      getPublicUrl: (path) => supabase.storage.from(bucket).getPublicUrl(path),
      createSignedUrl: async (path, expiresIn) => {
        const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expiresIn);
        return { data, error };
      },
    }),
  },
  rpc: async (functionName, params) => {
    const { data, error } = await supabase.rpc(functionName, params);
    return { data, error };
  },
  channel: (name) => supabase.channel(name),
};

// Helper to create query builder
function createQueryBuilder(query: any): any {
  return {
    eq: (col, val) => createQueryBuilder(query.eq(col, val)),
    neq: (col, val) => createQueryBuilder(query.neq(col, val)),
    gt: (col, val) => createQueryBuilder(query.gt(col, val)),
    gte: (col, val) => createQueryBuilder(query.gte(col, val)),
    lt: (col, val) => createQueryBuilder(query.lt(col, val)),
    lte: (col, val) => createQueryBuilder(query.lte(col, val)),
    in: (col, vals) => createQueryBuilder(query.in(col, vals)),
    is: (col, val) => createQueryBuilder(query.is(col, val)),
    like: (col, pattern) => createQueryBuilder(query.like(col, pattern)),
    ilike: (col, pattern) => createQueryBuilder(query.ilike(col, pattern)),
    order: (col, opts) => createQueryBuilder(query.order(col, opts)),
    limit: (count) => createQueryBuilder(query.limit(count)),
    single: async () => {
      const { data, error } = await query.single();
      return { data, error };
    },
    then: (onfulfilled, onrejected) => query.then(onfulfilled, onrejected),
  };
}
```

#### Step 1.3: Create REST API Adapter (Future)

Create `src/lib/api/restAdapter.ts`:

```typescript
import type { ApiClient } from "./types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";

export const restAdapter: ApiClient = {
  auth: {
    signUp: async (email, password, userData) => {
      const response = await fetch(`${API_BASE_URL}/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, ...userData }),
      });
      const data = await response.json();
      return { data: data.data, error: data.error ? new Error(data.error) : null };
    },
    // ... implement other methods
  },
  from: (table) => ({
    select: (columns) => createRestQueryBuilder(table, "GET", columns),
    insert: async (data) => {
      const response = await fetch(`${API_BASE_URL}/${table}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json();
      return { data: result.data, error: result.error ? new Error(result.error) : null };
    },
    // ... implement other methods
  }),
  // ... implement storage, rpc, channel
};

function createRestQueryBuilder(table: string, method: string, columns?: string): any {
  // Build query parameters and return builder
  // ...
}
```

#### Step 1.4: Create API Factory

Create `src/lib/api/index.ts`:

```typescript
import { supabaseAdapter } from "./supabaseAdapter";
// import { restAdapter } from "./restAdapter"; // Uncomment when ready
import type { ApiClient } from "./types";

// Choose adapter based on environment
const getApiClient = (): ApiClient => {
  const apiType = import.meta.env.VITE_API_TYPE || "supabase";
  
  switch (apiType) {
    case "rest":
      // return restAdapter; // Uncomment when ready
      throw new Error("REST adapter not yet implemented");
    case "supabase":
    default:
      return supabaseAdapter;
  }
};

export const api = getApiClient();
export type { ApiClient } from "./types";
```

#### Step 1.5: Update Imports Gradually

**Strategy:** Replace imports file by file, starting with least critical.

**Example Migration:**

**Before:**
```typescript
import { supabase } from "@/integrations/supabase/client";

const { data } = await supabase.from("customers").select("*");
```

**After:**
```typescript
import { api } from "@/lib/api";

const { data } = await api.from("customers").select("*");
```

**Migration Order:**
1. Start with hooks (least UI impact)
2. Then components
3. Finally pages

### Phase 2: Identify All Supabase Dependencies

#### Files Requiring Modification

**Total: 39 files need import changes**

**Priority 1 - Core Auth (3 files):**
- `src/lib/supabase.ts` → Replace with `api.auth`
- `src/contexts/AuthContext.tsx` → Use `api.auth`
- `src/components/DashboardLayout.tsx` → Use `api.auth`

**Priority 2 - Hooks (10 files):**
- All files in `src/hooks/` using `supabase`

**Priority 3 - Components (18 files):**
- All components using `supabase`

**Priority 4 - Pages (11 files):**
- All pages using `supabase`

### Phase 3: Separate UI from Data Logic

#### Current Structure Issues

- Components directly call Supabase
- Business logic mixed with UI
- Hard to test
- Hard to swap backends

#### Target Structure

```
src/
├── lib/
│   ├── api/              # API abstraction layer
│   │   ├── types.ts
│   │   ├── supabaseAdapter.ts
│   │   ├── restAdapter.ts
│   │   └── index.ts
│   ├── services/         # Business logic services
│   │   ├── authService.ts
│   │   ├── customerService.ts
│   │   ├── workOrderService.ts
│   │   ├── invoiceService.ts
│   │   ├── expenseService.ts
│   │   ├── accountService.ts
│   │   └── loyaltyCardService.ts
│   └── ...
├── hooks/                # React hooks (use services)
├── components/           # UI components (use hooks)
└── pages/                # Page components (use components)
```

#### Service Layer Example

Create `src/lib/services/customerService.ts`:

```typescript
import { api } from "@/lib/api";

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  // ... other fields
}

export const customerService = {
  async list(organizationId: string): Promise<Customer[]> {
    const { data, error } = await api
      .from("customers")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false });
    
    if (error) throw error;
    return data || [];
  },
  
  async getById(id: string): Promise<Customer | null> {
    const { data, error } = await api
      .from("customers")
      .select("*")
      .eq("id", id)
      .single();
    
    if (error) throw error;
    return data;
  },
  
  async create(customer: Omit<Customer, "id">): Promise<Customer> {
    const { data, error } = await api
      .from("customers")
      .insert(customer);
    
    if (error) throw error;
    return data[0];
  },
  
  async update(id: string, updates: Partial<Customer>): Promise<Customer> {
    const { data, error } = await api
      .from("customers")
      .update(updates)
      .eq("id", id)
      .single();
    
    if (error) throw error;
    return data;
  },
  
  async delete(id: string): Promise<void> {
    const { error } = await api
      .from("customers")
      .delete()
      .eq("id", id);
    
    if (error) throw error;
  },
};
```

**Then update hooks to use services:**

```typescript
// src/hooks/useCustomers.ts
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { customerService } from "@/lib/services/customerService";
import { useAuth } from "@/contexts/AuthContext";

export function useCustomers() {
  const { user } = useAuth();
  // ... get organizationId
  
  return useQuery({
    queryKey: ["customers", organizationId],
    queryFn: () => customerService.list(organizationId),
  });
}
```

---

## New Backend Architecture Plan

### Technology Stack Options

#### Option A: Node.js + Express + PostgreSQL

**Pros:**
- Simple, familiar stack
- Large ecosystem
- Easy to deploy
- Good for MVP

**Cons:**
- Less structured than NestJS
- More boilerplate needed

#### Option B: NestJS + PostgreSQL (Recommended)

**Pros:**
- TypeScript-first
- Built-in dependency injection
- Modular architecture
- Great for large applications
- Built-in validation, guards, interceptors

**Cons:**
- Steeper learning curve
- More opinionated

**Recommendation:** Use **NestJS** for better structure and scalability.

### Backend Folder Structure

```
backend/
├── src/
│   ├── main.ts                 # Application entry point
│   ├── app.module.ts           # Root module
│   ├── config/                 # Configuration
│   │   ├── database.config.ts
│   │   ├── auth.config.ts
│   │   └── storage.config.ts
│   ├── common/                 # Shared utilities
│   │   ├── decorators/
│   │   ├── guards/
│   │   ├── interceptors/
│   │   ├── filters/
│   │   └── pipes/
│   ├── auth/                   # Authentication module
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── auth.module.ts
│   │   ├── strategies/
│   │   │   └── jwt.strategy.ts
│   │   └── guards/
│   │       └── jwt-auth.guard.ts
│   ├── users/                  # User management
│   │   ├── users.controller.ts
│   │   ├── users.service.ts
│   │   ├── users.module.ts
│   │   └── entities/
│   │       └── user.entity.ts
│   ├── organizations/          # Organization management
│   ├── customers/             # Customer management
│   ├── vehicles/              # Vehicle management
│   ├── work-orders/           # Work order management
│   ├── invoices/              # Invoice management
│   ├── payments/              # Payment processing
│   ├── expenses/              # Expense management
│   ├── accounts/              # Accounting system
│   ├── transactions/          # Transaction management
│   ├── loyalty-cards/         # Loyalty card system
│   ├── services/              # Service management
│   ├── employees/             # Employee management
│   ├── notifications/         # Notification system
│   └── storage/               # File storage service
├── prisma/                    # Prisma ORM (if using Prisma)
│   ├── schema.prisma
│   └── migrations/
├── test/                      # E2E tests
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
└── nest-cli.json
```

### Database Schema (PostgreSQL)

#### Core Tables

**1. organizations**
```sql
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name TEXT NOT NULL,
  phone TEXT,
  mobile TEXT,
  email TEXT,
  address TEXT,
  city TEXT,
  country TEXT NOT NULL,
  logo_url TEXT,
  tax_number TEXT,
  tax_percentage NUMERIC(5,2) DEFAULT 0,
  invoice_title TEXT DEFAULT 'Invoice',
  invoice_sequence_start INTEGER DEFAULT 1,
  default_cash_account_id UUID,
  default_card_account_id UUID,
  default_bank_account_id UUID,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**2. users** (extends auth.users if using Supabase Auth, or standalone)
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  organization_id UUID REFERENCES organizations(id),
  full_name TEXT,
  username TEXT,
  phone TEXT,
  address TEXT,
  avatar_url TEXT,
  salary_type TEXT CHECK (salary_type IN ('monthly', 'daily', 'hourly')),
  salary_value NUMERIC(10,2),
  commission_percentage NUMERIC(5,2),
  commission_enabled BOOLEAN DEFAULT false,
  pin TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**3. user_roles**
```sql
CREATE TABLE user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'manager', 'accountant', 'receptionist', 'technician', 'supervisor')),
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, role)
);
```

**4. customers**
```sql
CREATE TABLE customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  address TEXT,
  country TEXT,
  is_deleted BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**5. vehicles**
```sql
CREATE TABLE vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  plate_number TEXT NOT NULL,
  vehicle_type TEXT CHECK (vehicle_type IN ('sedan', 'suv', 'truck', 'motorcycle')),
  photo_url TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**6. work_orders**
```sql
CREATE TABLE work_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  work_order_number TEXT UNIQUE NOT NULL,
  customer_id UUID REFERENCES customers(id),
  vehicle_id UUID REFERENCES vehicles(id),
  service_id UUID REFERENCES services(id),
  technician_id UUID REFERENCES users(id),
  status TEXT CHECK (status IN ('waiting', 'in_progress', 'completed', 'cancelled')) DEFAULT 'waiting',
  queue_number INTEGER,
  queue_date DATE,
  started_at TIMESTAMP,
  estimated_completion TIMESTAMP,
  actual_completion TIMESTAMP,
  loyalty_card_id UUID REFERENCES customer_loyalty_cards(id),
  is_loyalty_service BOOLEAN DEFAULT false,
  loyalty_discount_amount NUMERIC(10,2) DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**7. invoices**
```sql
CREATE TABLE invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  invoice_number TEXT UNIQUE NOT NULL,
  customer_id UUID REFERENCES customers(id),
  work_order_id UUID REFERENCES work_orders(id),
  loyalty_card_id UUID REFERENCES customer_loyalty_cards(id),
  subtotal NUMERIC(10,2) NOT NULL,
  tax_amount NUMERIC(10,2) DEFAULT 0,
  loyalty_discount_amount NUMERIC(10,2) DEFAULT 0,
  total_amount NUMERIC(10,2) NOT NULL,
  status TEXT CHECK (status IN ('pending', 'partial', 'paid')) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**8. payments**
```sql
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  invoice_id UUID REFERENCES invoices(id) ON DELETE CASCADE,
  payment_account_id UUID REFERENCES accounts(id),
  amount NUMERIC(10,2) NOT NULL,
  payment_method TEXT CHECK (payment_method IN ('cash', 'bank_transfer', 'cheque', 'credit_card')),
  payment_date TIMESTAMP DEFAULT NOW(),
  payment_reference TEXT,
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
```

**9. accounts** (Chart of Accounts)
```sql
CREATE TABLE accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  parent_account_id UUID REFERENCES accounts(id),
  account_code TEXT NOT NULL,
  account_name TEXT NOT NULL,
  account_name_ar TEXT,
  account_type TEXT CHECK (account_type IN ('asset', 'liability', 'equity', 'revenue', 'expense')) NOT NULL,
  opening_balance NUMERIC(15,2) DEFAULT 0,
  current_balance NUMERIC(15,2) DEFAULT 0,
  is_system_account BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  description TEXT,
  description_ar TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(organization_id, account_code)
);
```

**10. transactions** (Double-entry accounting)
```sql
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  transaction_number TEXT UNIQUE NOT NULL,
  transaction_date DATE NOT NULL,
  transaction_type TEXT CHECK (transaction_type IN ('invoice_payment', 'expense', 'adjustment', 'opening_balance', 'transfer')),
  account_id UUID REFERENCES accounts(id),
  debit_amount NUMERIC(15,2) DEFAULT 0,
  credit_amount NUMERIC(15,2) DEFAULT 0,
  reference_type TEXT,
  reference_id UUID,
  description TEXT,
  description_ar TEXT,
  status TEXT CHECK (status IN ('draft', 'pending', 'approved', 'rejected')) DEFAULT 'draft',
  created_by UUID REFERENCES users(id),
  approved_by UUID REFERENCES users(id),
  approved_at TIMESTAMP,
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**11. expenses**
```sql
CREATE TABLE expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  expense_number TEXT UNIQUE NOT NULL,
  expense_category_id UUID REFERENCES accounts(id),
  paid_from_account_id UUID REFERENCES accounts(id),
  amount NUMERIC(10,2) NOT NULL,
  expense_date DATE NOT NULL,
  description TEXT,
  description_ar TEXT,
  vendor_name TEXT,
  vendor_phone TEXT,
  payment_method TEXT CHECK (payment_method IN ('cash', 'bank_transfer', 'cheque', 'credit_card')),
  receipt_url TEXT,
  status TEXT CHECK (status IN ('draft', 'pending_approval', 'approved', 'rejected', 'paid')) DEFAULT 'draft',
  created_by UUID REFERENCES users(id),
  approved_by UUID REFERENCES users(id),
  approved_at TIMESTAMP,
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**12. loyalty_card_types**
```sql
CREATE TABLE loyalty_card_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  card_type TEXT CHECK (card_type IN ('prepaid_package', 'stamp_reward')) NOT NULL,
  name TEXT NOT NULL,
  name_ar TEXT,
  description TEXT,
  description_ar TEXT,
  package_price NUMERIC(10,2),
  services_count INTEGER,
  visits_required INTEGER,
  free_visits_earned INTEGER,
  valid_for_days INTEGER,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**13. customer_loyalty_cards**
```sql
CREATE TABLE customer_loyalty_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  card_type_id UUID REFERENCES loyalty_card_types(id),
  status TEXT CHECK (status IN ('active', 'used_up', 'expired', 'cancelled')) DEFAULT 'active',
  purchase_date TIMESTAMP,
  activated_date TIMESTAMP,
  expires_at TIMESTAMP,
  purchase_price NUMERIC(10,2),
  services_remaining INTEGER DEFAULT 0,
  current_stamps INTEGER DEFAULT 0,
  free_services_available INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**Additional tables:** services, service_groups, expense_approvers, expense_approvals, notifications, work_order_history, etc.

### REST API Routes

#### Authentication Routes

```
POST   /api/auth/signup          # User registration
POST   /api/auth/signin          # User login
POST   /api/auth/signout         # User logout
GET    /api/auth/me              # Get current user
POST   /api/auth/refresh         # Refresh token
POST   /api/auth/forgot-password # Password reset request
POST   /api/auth/reset-password  # Reset password
```

#### Customer Routes

```
GET    /api/customers                    # List customers
POST   /api/customers                    # Create customer
GET    /api/customers/:id                # Get customer
PATCH  /api/customers/:id                # Update customer
DELETE /api/customers/:id                # Delete customer
GET    /api/customers/:id/vehicles       # Get customer vehicles
GET    /api/customers/:id/work-orders    # Get customer work orders
GET    /api/customers/:id/invoices       # Get customer invoices
GET    /api/customers/:id/loyalty-cards  # Get customer loyalty cards
```

#### Vehicle Routes

```
GET    /api/vehicles           # List vehicles
POST   /api/vehicles           # Create vehicle
GET    /api/vehicles/:id       # Get vehicle
PATCH  /api/vehicles/:id       # Update vehicle
DELETE /api/vehicles/:id       # Delete vehicle
```

#### Work Order Routes

```
GET    /api/work-orders                    # List work orders
POST   /api/work-orders                    # Create work order
GET    /api/work-orders/:id                # Get work order
PATCH  /api/work-orders/:id                # Update work order
DELETE /api/work-orders/:id                # Delete work order
POST   /api/work-orders/:id/start          # Start work order
POST   /api/work-orders/:id/complete       # Complete work order
POST   /api/work-orders/:id/cancel         # Cancel work order
GET    /api/work-orders/:id/invoice        # Get work order invoice
POST   /api/work-orders/:id/create-invoice # Create invoice from work order
```

#### Invoice Routes

```
GET    /api/invoices              # List invoices
POST   /api/invoices               # Create invoice
GET    /api/invoices/:id          # Get invoice
PATCH  /api/invoices/:id          # Update invoice
DELETE /api/invoices/:id          # Delete invoice
GET    /api/invoices/:id/payments # Get invoice payments
POST   /api/invoices/:id/payments # Add payment to invoice
```

#### Payment Routes

```
GET    /api/payments      # List payments
POST   /api/payments      # Create payment
GET    /api/payments/:id  # Get payment
DELETE /api/payments/:id  # Delete payment
```

#### Expense Routes

```
GET    /api/expenses                    # List expenses
POST   /api/expenses                    # Create expense
GET    /api/expenses/:id                # Get expense
PATCH  /api/expenses/:id                # Update expense
DELETE /api/expenses/:id                # Delete expense
POST   /api/expenses/:id/submit         # Submit for approval
POST   /api/expenses/:id/approve        # Approve expense
POST   /api/expenses/:id/reject         # Reject expense
GET    /api/expenses/:id/approvals      # Get approval history
```

#### Account Routes

```
GET    /api/accounts                    # List accounts
POST   /api/accounts                    # Create account
GET    /api/accounts/:id                # Get account
PATCH  /api/accounts/:id                # Update account
DELETE /api/accounts/:id                # Delete account
GET    /api/accounts/:id/ledger         # Get account ledger
POST   /api/accounts/initialize-default # Initialize default accounts
```

#### Transaction Routes

```
GET    /api/transactions      # List transactions
POST   /api/transactions      # Create transaction
GET    /api/transactions/:id  # Get transaction
PATCH  /api/transactions/:id # Update transaction
DELETE /api/transactions/:id # Delete transaction
```

#### Loyalty Card Routes

```
GET    /api/loyalty-card-types          # List card types
POST   /api/loyalty-card-types          # Create card type
GET    /api/loyalty-card-types/:id     # Get card type
PATCH  /api/loyalty-card-types/:id     # Update card type
DELETE /api/loyalty-card-types/:id     # Delete card type
GET    /api/loyalty-cards               # List customer loyalty cards
POST   /api/loyalty-cards               # Create/sell loyalty card
GET    /api/loyalty-cards/:id           # Get loyalty card
PATCH  /api/loyalty-cards/:id           # Update loyalty card
POST   /api/loyalty-cards/:id/use       # Use loyalty card service
POST   /api/loyalty-cards/:id/validate  # Validate loyalty card
```

#### Service Routes

```
GET    /api/services      # List services
POST   /api/services      # Create service
GET    /api/services/:id  # Get service
PATCH  /api/services/:id # Update service
DELETE /api/services/:id # Delete service
```

#### Employee Routes

```
GET    /api/employees      # List employees
POST   /api/employees      # Create employee
GET    /api/employees/:id  # Get employee
PATCH  /api/employees/:id # Update employee
DELETE /api/employees/:id # Delete employee
GET    /api/employees/:id/stats # Get employee statistics
```

#### Organization Routes

```
GET    /api/organizations      # Get current organization
PATCH  /api/organizations     # Update organization
POST   /api/organizations/logo # Upload logo
```

#### Storage Routes

```
POST   /api/storage/upload           # Upload file
DELETE /api/storage/:bucket/:path   # Delete file
GET    /api/storage/:bucket/:path    # Get file URL
```

#### Dashboard/Stats Routes

```
GET    /api/dashboard/stats           # Get dashboard statistics
GET    /api/dashboard/financial-stats # Get financial statistics
GET    /api/dashboard/profit-stats    # Get profit statistics
GET    /api/dashboard/work-order-stats # Get work order statistics
GET    /api/dashboard/technician-stats # Get technician statistics
```

### Authentication System

#### JWT-Based Authentication

**Implementation:**

1. **Install Dependencies:**
```bash
npm install @nestjs/jwt @nestjs/passport passport passport-jwt bcrypt
npm install -D @types/passport-jwt @types/bcrypt
```

2. **JWT Strategy:**
```typescript
// src/auth/strategies/jwt.strategy.ts
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET,
    });
  }

  async validate(payload: any) {
    return { userId: payload.sub, email: payload.email, organizationId: payload.organizationId };
  }
}
```

3. **Auth Guard:**
```typescript
// src/auth/guards/jwt-auth.guard.ts
import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
```

4. **Auth Service:**
```typescript
// src/auth/auth.service.ts
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async signIn(email: string, password: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid credentials');
    }
    
    const payload = { sub: user.id, email: user.email, organizationId: user.organizationId };
    return {
      access_token: await this.jwtService.signAsync(payload),
      user,
    };
  }

  async signUp(email: string, password: string, userData: any) {
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await this.usersService.create({ email, passwordHash, ...userData });
    
    const payload = { sub: user.id, email: user.email, organizationId: user.organizationId };
    return {
      access_token: await this.jwtService.signAsync(payload),
      user,
    };
  }
}
```

### Storage System

#### File Upload with Multer

**Implementation:**

1. **Install Dependencies:**
```bash
npm install @nestjs/platform-express multer
npm install -D @types/multer
```

2. **Storage Service:**
```typescript
// src/storage/storage.service.ts
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class StorageService {
  private readonly uploadPath: string;

  constructor(private configService: ConfigService) {
    this.uploadPath = this.configService.get('UPLOAD_PATH', './uploads');
    this.ensureDirectoryExists(this.uploadPath);
  }

  async uploadFile(file: Express.Multer.File, bucket: string, filename: string): Promise<string> {
    const bucketPath = path.join(this.uploadPath, bucket);
    this.ensureDirectoryExists(bucketPath);
    
    const filePath = path.join(bucketPath, filename);
    fs.writeFileSync(filePath, file.buffer);
    
    return `/storage/${bucket}/${filename}`;
  }

  async deleteFile(bucket: string, filePath: string): Promise<void> {
    const fullPath = path.join(this.uploadPath, bucket, filePath);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  }

  getPublicUrl(bucket: string, filePath: string): string {
    return `${this.configService.get('API_URL')}/storage/${bucket}/${filePath}`;
  }

  private ensureDirectoryExists(dirPath: string): void {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  }
}
```

3. **Storage Controller:**
```typescript
// src/storage/storage.controller.ts
import { Controller, Post, Delete, Get, Param, UseInterceptors, UploadedFile, UseGuards } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { StorageService } from './storage.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('storage')
@UseGuards(JwtAuthGuard)
export class StorageController {
  constructor(private storageService: StorageService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Body('bucket') bucket: string,
    @Body('path') filePath: string,
  ) {
    const path = await this.storageService.uploadFile(file, bucket, filePath);
    return { path, url: this.storageService.getPublicUrl(bucket, filePath) };
  }

  @Delete(':bucket/:path')
  async deleteFile(@Param('bucket') bucket: string, @Param('path') filePath: string) {
    await this.storageService.deleteFile(bucket, filePath);
    return { success: true };
  }

  @Get(':bucket/:path')
  getFileUrl(@Param('bucket') bucket: string, @Param('path') filePath: string) {
    return { url: this.storageService.getPublicUrl(bucket, filePath) };
  }
}
```

**Alternative: Use Cloud Storage (AWS S3, Google Cloud Storage, etc.)**

### Step-by-Step Migration Plan

#### Phase 1: Setup New Backend (Week 1)

1. **Initialize NestJS Project:**
```bash
npm i -g @nestjs/cli
nest new backend
cd backend
```

2. **Install Dependencies:**
```bash
npm install @nestjs/typeorm typeorm pg
npm install @nestjs/jwt @nestjs/passport passport passport-jwt bcrypt
npm install @nestjs/config class-validator class-transformer
npm install multer
npm install -D @types/passport-jwt @types/bcrypt @types/multer
```

3. **Setup Database Connection:**
```typescript
// src/config/database.config.ts
import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export const databaseConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 5432,
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'kaleam_wash',
  entities: [__dirname + '/../**/*.entity{.ts,.js}'],
  synchronize: process.env.NODE_ENV !== 'production', // false in production
  logging: process.env.NODE_ENV === 'development',
};
```

4. **Create Database Schema:**
   - Use TypeORM entities or Prisma schema
   - Run migrations

#### Phase 2: Implement Core Modules (Week 2-3)

1. **Auth Module**
   - JWT authentication
   - Sign up, sign in, sign out
   - Password reset

2. **Users Module**
   - User CRUD
   - Profile management

3. **Organizations Module**
   - Organization management

4. **Customers Module**
   - Customer CRUD
   - Vehicle management

#### Phase 3: Implement Business Logic (Week 4-6)

1. **Work Orders Module**
2. **Invoices Module**
3. **Payments Module**
4. **Expenses Module**
5. **Accounts Module**
6. **Transactions Module**
7. **Loyalty Cards Module**

#### Phase 4: Frontend Integration (Week 7-8)

1. **Update API Adapter:**
   - Implement `restAdapter.ts`
   - Replace Supabase calls with REST API calls

2. **Update Services:**
   - Modify services to use REST API

3. **Test Integration:**
   - Test all features
   - Fix issues

#### Phase 5: Real-time Features (Week 9)

1. **Implement WebSockets:**
   - Use Socket.io or native WebSockets
   - Replace Supabase real-time subscriptions

2. **Update Frontend:**
   - Replace Supabase channels with WebSocket connections

#### Phase 6: Storage Migration (Week 10)

1. **Migrate Files:**
   - Download from Supabase Storage
   - Upload to new storage system

2. **Update File URLs:**
   - Update database references

#### Phase 7: Testing & Deployment (Week 11-12)

1. **Testing:**
   - Unit tests
   - Integration tests
   - E2E tests

2. **Deployment:**
   - Deploy backend
   - Deploy frontend
   - Update DNS

### Environment Variables

**Backend `.env`:**
```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_NAME=kaleam_wash

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=7d

# API
API_URL=http://localhost:3000
PORT=3000
NODE_ENV=development

# Storage
UPLOAD_PATH=./uploads
STORAGE_TYPE=local  # or 's3', 'gcs'

# CORS
CORS_ORIGIN=http://localhost:8080
```

**Frontend `.env.local`:**
```env
VITE_API_TYPE=rest
VITE_API_BASE_URL=http://localhost:3000/api
```

---

## Summary

### Quick Start Commands (macOS)

```bash
# 1. Install Node.js
brew install node

# 2. Navigate to project
cd /Users/ibrahimabuyabes/Downloads/kaleam-sparkle-flow-main

# 3. Install dependencies
npm install

# 4. Create .env.local
cat > .env.local << EOF
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-anon-key
VITE_SUPABASE_PROJECT_ID=your-project-id
EOF

# 5. Run development server
npm run dev

# 6. Open browser
open http://localhost:8080
```

### Key Statistics

- **Total Dependencies:** 85 packages
- **Files Using Supabase:** 39 files
- **Database Tables:** 20+ tables
- **API Endpoints Needed:** 100+ endpoints
- **Estimated Migration Time:** 12 weeks

### Next Steps

1. ✅ Complete dependency analysis
2. ✅ Setup local development environment
3. ⏳ Create API abstraction layer
4. ⏳ Implement REST API backend
5. ⏳ Migrate frontend to use REST API
6. ⏳ Deploy and test

---

**Document Version:** 1.0.0  
**Last Updated:** 2025  
**Maintained By:** Development Team

