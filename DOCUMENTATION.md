# Kaleam Wash - Car Wash Management System

## Complete Technical Documentation

**Version:** 1.0.0  
**Last Updated:** 2025  
**Language:** English/arabic

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Technology Stack](#technology-stack)
3. [Project Structure](#project-structure)
4. [Database Schema](#database-schema)
5. [Developer Guide](#developer-guide)
6. [Deployment Guide](#deployment-guide)
7. [User FAQ](#user-faq)

---

## Project Overview

Kaleam Wash is a comprehensive car wash management system designed for managing work orders, invoices, customers, employees, accounting, and loyalty programs. The system supports multi-language (Arabic/English) and provides role-based access control.

### Key Features

- **Work Order Management**: Create, track, and manage car wash service orders
- **Customer Management**: Maintain customer profiles and vehicle information
- **Loyalty Card System**: Prepaid packages and stamp reward cards
- **Invoice & Payment Processing**: Generate invoices with automatic accounting entries
- **Expense Management**: Track expenses with multi-level approval workflow
- **Employee Management**: Manage technicians with salary and commission tracking
- **Accounting System**: Complete chart of accounts with automated transaction recording
- **Multi-Language Support**: Full Arabic and English localization
- **Role-Based Access Control**: Admin, Manager, Accountant, Receptionist, Technician roles

---

## Technology Stack

### Frontend

- **React 18.3.1**: UI library
- **TypeScript**: Type-safe JavaScript
- **Vite**: Build tool and dev server
- **React Router DOM 6.30.1**: Client-side routing
- **Tailwind CSS**: Utility-first CSS framework
- **shadcn/ui**: Component library built on Radix UI
- **Framer Motion 11.18.2**: Animation library
- **i18next**: Internationalization framework
- **React Hook Form 7.61.1**: Form management
- **Zod 3.25.76**: Schema validation
- **TanStack Query 5.83.0**: Data fetching and caching
- **Recharts 2.15.4**: Chart visualization
- **date-fns 3.6.0**: Date manipulation
- **Sonner**: Toast notifications

### Backend (Lovable Cloud / Supabase)

- **Supabase**: Backend-as-a-Service
  - **PostgreSQL**: Database
  - **Row Level Security (RLS)**: Data access policies
  - **Realtime**: WebSocket connections
  - **Authentication**: Built-in auth system
  - **Storage**: File storage buckets
  - **Edge Functions**: Serverless functions

### Development Tools

- **ESLint**: Code linting
- **PostCSS**: CSS processing
- **Bun**: Package manager (alternative to npm)

---

## Project Structure

```
kaleam-wash/
├── public/                      # Static assets
│   ├── logo.png
│   ├── robots.txt
│   └── favicon.ico
├── src/
│   ├── assets/                  # Images and static files
│   │   ├── accounts-bg.png
│   │   └── car-wash-logo.png
│   ├── components/              # React components
│   │   ├── ui/                  # shadcn UI components
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── form.tsx
│   │   │   ├── input.tsx
│   │   │   ├── select.tsx
│   │   │   ├── table.tsx
│   │   │   └── ... (40+ UI components)
│   │   ├── AccountDialog.tsx
│   │   ├── AccountsTable.tsx
│   │   ├── AppSidebar.tsx
│   │   ├── CustomerLoyaltyTab.tsx
│   │   ├── DashboardLayout.tsx
│   │   ├── ExpenseDialog.tsx
│   │   ├── ExpensesTable.tsx
│   │   ├── InvoiceActionButton.tsx
│   │   ├── LanguageSwitcher.tsx
│   │   ├── LoyaltyCardsManagement.tsx
│   │   ├── MobileNav.tsx
│   │   ├── NotificationBell.tsx
│   │   ├── PaymentDialog.tsx
│   │   ├── ProtectedRoute.tsx
│   │   ├── ServicesManagement.tsx
│   │   ├── TransactionsTable.tsx
│   │   ├── WorkOrderLoyaltyCards.tsx
│   │   └── ... (50+ components)
│   ├── contexts/                # React contexts
│   │   └── AuthContext.tsx
│   ├── hooks/                   # Custom React hooks
│   │   ├── use-mobile.tsx
│   │   ├── use-toast.ts
│   │   ├── useAccountBalances.ts
│   │   ├── useCurrency.ts
│   │   ├── useCustomerCards.ts
│   │   ├── useDashboardStats.ts
│   │   ├── useFeatureAccess.ts
│   │   ├── useFinancialStats.ts
│   │   ├── useProfitStats.ts
│   │   └── ... (15+ hooks)
│   ├── integrations/
│   │   └── supabase/
│   │       ├── client.ts        # Supabase client (auto-generated)
│   │       └── types.ts         # Database types (auto-generated)
│   ├── lib/                     # Utility functions
│   │   ├── countries.ts
│   │   ├── currency.ts
│   │   ├── i18n.ts
│   │   ├── supabase.ts
│   │   └── utils.ts
│   ├── locales/                 # Translation files
│   │   ├── ar.json              # Arabic translations
│   │   └── en.json              # English translations
│   ├── pages/                   # Page components
│   │   ├── Accounts.tsx
│   │   ├── AccountLedger.tsx
│   │   ├── Auth.tsx
│   │   ├── CustomerLoyaltyCards.tsx
│   │   ├── Customers.tsx
│   │   ├── Dashboard.tsx
│   │   ├── ExpenseApprovers.tsx
│   │   ├── Expenses.tsx
│   │   ├── Index.tsx
│   │   ├── InvoiceDetail.tsx
│   │   ├── InvoiceList.tsx
│   │   ├── NotFound.tsx
│   │   ├── Settings.tsx
│   │   ├── TechnicianDetail.tsx
│   │   ├── Transactions.tsx
│   │   ├── WorkOrderCreate.tsx
│   │   ├── WorkOrderDetail.tsx
│   │   └── WorkOrderList.tsx
│   ├── App.tsx                  # Main app component
│   ├── App.css
│   ├── index.css                # Global styles and design tokens
│   ├── main.tsx                 # App entry point
│   └── vite-env.d.ts
├── supabase/
│   ├── config.toml              # Supabase configuration (auto-generated)
│   ├── functions/               # Edge functions
│   │   └── create-employee/
│   │       └── index.ts
│   └── migrations/              # Database migrations (read-only)
├── .env                         # Environment variables (auto-generated)
├── .gitignore
├── components.json              # shadcn config
├── eslint.config.js
├── index.html
├── package.json
├── package-lock.json
├── postcss.config.js
├── README.md
├── tailwind.config.ts           # Tailwind configuration
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
└── vite.config.ts
```

### Key Directories Explained

- **`/components/ui/`**: Reusable UI components from shadcn/ui library
- **`/components/`**: Business logic components (dialogs, tables, forms)
- **`/pages/`**: Route-level page components
- **`/hooks/`**: Custom React hooks for data fetching and state management
- **`/contexts/`**: Global state management via React Context
- **`/locales/`**: i18n translation files (ar.json, en.json)
- **`/integrations/supabase/`**: Auto-generated Supabase client and types (DO NOT EDIT)

---

## Database Schema

### Core Tables

#### 1. **organizations**

Master organization table for multi-tenancy.

```sql
- id (uuid, primary key)
- company_name (text)
- phone, mobile, email (text)
- address, city, country (text)
- logo_url (text)
- tax_number, tax_percentage (numeric)
- invoice_title, invoice_sequence_start
- default_cash_account_id, default_card_account_id, default_bank_account_id
- created_at, updated_at
```

#### 2. **profiles**

User profiles linked to auth.users.

```sql
- id (uuid, foreign key to auth.users)
- organization_id (uuid, foreign key)
- full_name, username, phone, address (text)
- avatar_url (text)
- salary_type (enum: monthly, daily, hourly)
- salary_value, commission_percentage (numeric)
- commission_enabled (boolean)
- pin (text) - for quick login
- created_at, updated_at
```

#### 3. **user_roles**

Role assignment for access control.

```sql
- id (uuid, primary key)
- user_id (uuid, foreign key)
- role (enum: admin, manager, accountant, receptionist, technician, supervisor)
```

#### 4. **customers**

Customer information.

```sql
- id (uuid, primary key)
- organization_id (uuid, foreign key)
- name, phone, email (text)
- address, country (text)
- is_deleted (boolean)
- created_at, updated_at
```

#### 5. **vehicles**

Customer vehicles.

```sql
- id (uuid, primary key)
- organization_id (uuid, foreign key)
- customer_id (uuid, foreign key)
- plate_number (text)
- vehicle_type (text: sedan, suv, truck, motorcycle)
- photo_url (text)
- created_at, updated_at
```

#### 6. **services**

Service definitions and pricing.

```sql
- id (uuid, primary key)
- organization_id (uuid, foreign key)
- group_id (uuid, foreign key to service_groups)
- name, name_ar, description, description_ar (text)
- sedan_price, suv_price, motorcycle_price, truck_price (numeric)
- estimated_time (integer, minutes)
- tax_percentage (numeric)
- commission_enabled (boolean)
- is_active (boolean)
- created_at, updated_at
```

#### 7. **work_orders**

Service work orders.

```sql
- id (uuid, primary key)
- organization_id (uuid, foreign key)
- work_order_number (text, auto-generated)
- customer_id (uuid, foreign key)
- vehicle_id (uuid, foreign key)
- service_id (uuid, foreign key)
- technician_id (uuid, foreign key)
- status (enum: waiting, in_progress, completed, cancelled)
- queue_number (integer, daily sequence)
- queue_date (date)
- started_at, estimated_completion, actual_completion (timestamp)
- loyalty_card_id (uuid, foreign key)
- is_loyalty_service (boolean)
- loyalty_discount_amount (numeric)
- notes (text)
- created_at, updated_at
```

#### 8. **invoices**

Invoices linked to work orders.

```sql
- id (uuid, primary key)
- organization_id (uuid, foreign key)
- invoice_number (text, auto-generated)
- customer_id (uuid, foreign key)
- work_order_id (uuid, foreign key)
- loyalty_card_id (uuid, foreign key)
- subtotal, tax_amount, loyalty_discount_amount, total_amount (numeric)
- status (enum: pending, partial, paid)
- created_at, updated_at
```

#### 9. **payments**

Payment records for invoices.

```sql
- id (uuid, primary key)
- organization_id (uuid, foreign key)
- invoice_id (uuid, foreign key)
- payment_account_id (uuid, foreign key to accounts)
- amount (numeric)
- payment_method (enum: cash, bank_transfer, cheque, credit_card)
- payment_date (timestamp)
- payment_reference, notes (text)
- created_at
```

#### 10. **accounts**

Chart of accounts for accounting system.

```sql
- id (uuid, primary key)
- organization_id (uuid, foreign key)
- parent_account_id (uuid, self-referential)
- account_code (text, e.g., "1100", "5200")
- account_name, account_name_ar (text)
- account_type (enum: asset, liability, equity, revenue, expense)
- opening_balance, current_balance (numeric)
- is_system_account (boolean) - prevents deletion
- is_active (boolean)
- description, description_ar (text)
- created_at, updated_at
```

#### 11. **transactions**

Accounting transactions (double-entry).

```sql
- id (uuid, primary key)
- organization_id (uuid, foreign key)
- transaction_number (text, auto-generated)
- transaction_date (date)
- transaction_type (enum: invoice_payment, expense, adjustment, opening_balance, transfer)
- account_id (uuid, foreign key)
- debit_amount, credit_amount (numeric)
- reference_type, reference_id (text, uuid) - link to invoice/expense
- description, description_ar (text)
- status (enum: draft, pending, approved, rejected)
- created_by, approved_by (uuid)
- approved_at (timestamp)
- notes (text)
- created_at, updated_at
```

#### 12. **expenses**

Expense records.

```sql
- id (uuid, primary key)
- organization_id (uuid, foreign key)
- expense_number (text, auto-generated)
- expense_category_id (uuid, foreign key to accounts)
- paid_from_account_id (uuid, foreign key to accounts)
- amount (numeric)
- expense_date (date)
- description, description_ar (text)
- vendor_name, vendor_phone (text)
- payment_method (enum: cash, bank_transfer, cheque, credit_card)
- receipt_url (text)
- status (enum: draft, pending_approval, approved, rejected, paid)
- created_by, approved_by (uuid)
- approved_at (timestamp)
- notes (text)
- created_at, updated_at
```

#### 13. **expense_approvers**

Multi-level approval configuration.

```sql
- id (uuid, primary key)
- organization_id (uuid, foreign key)
- approver_user_id (uuid, foreign key)
- approval_level (integer, 1, 2, 3...)
- min_amount, max_amount (numeric) - approval range
- is_active (boolean)
- created_at, updated_at
```

#### 14. **expense_approvals**

Approval records for expenses.

```sql
- id (uuid, primary key)
- expense_id (uuid, foreign key)
- approval_level (integer)
- approver_user_id (uuid, foreign key)
- status (enum: pending, approved, rejected)
- comments (text)
- approved_at (timestamp)
- created_at
```

#### 15. **loyalty_card_types**

Loyalty card configurations.

```sql
- id (uuid, primary key)
- organization_id (uuid, foreign key)
- card_type (enum: prepaid_package, stamp_reward)
- name, name_ar (text)
- description, description_ar (text)
- package_price (numeric) - for prepaid packages
- services_count (integer) - for prepaid packages
- visits_required (integer) - for stamp rewards
- free_visits_earned (integer) - for stamp rewards
- valid_for_days (integer) - expiry period
- is_active (boolean)
- created_at, updated_at
```

#### 16. **customer_loyalty_cards**

Customer-owned loyalty cards.

```sql
- id (uuid, primary key)
- organization_id (uuid, foreign key)
- customer_id (uuid, foreign key)
- card_type_id (uuid, foreign key)
- status (enum: active, used_up, expired, cancelled)
- purchase_date, activated_date, expires_at (timestamp)
- purchase_price (numeric)
- services_remaining (integer) - for prepaid packages
- current_stamps (integer) - for stamp rewards
- free_services_available (integer) - for stamp rewards
- created_at, updated_at
```

#### 17. **loyalty_card_transactions**

Transaction log for loyalty card usage.

```sql
- id (uuid, primary key)
- organization_id (uuid, foreign key)
- loyalty_card_id (uuid, foreign key)
- work_order_id (uuid, foreign key)
- transaction_type (enum: purchase, service_use, stamp_add, reward_claim, expiry, refund)
- transaction_date (timestamp)
- services_change (integer)
- stamps_change (integer)
- free_services_change (integer)
- notes (text)
- created_by (uuid)
- created_at
```

#### 18. **notifications**

User notifications.

```sql
- id (uuid, primary key)
- organization_id (uuid, foreign key)
- user_id (uuid, foreign key)
- type (text: info, approval_request, expense_approved, expense_rejected)
- title, title_ar (text)
- message, message_ar (text)
- reference_type, reference_id (text, uuid)
- is_read (boolean)
- read_at (timestamp)
- created_at
```

### Database Functions

Key PostgreSQL functions used in the system:

1. **`generate_work_order_number(org_id)`**: Auto-generates work order numbers (W-YY-MM-XXXXX)
2. **`generate_transaction_number(org_id)`**: Auto-generates transaction numbers (TR-YY-MM-XXXXX)
3. **`generate_expense_number(org_id)`**: Auto-generates expense numbers (EXP-YY-MM-XXXXX)
4. **`generate_daily_queue_number(org_id)`**: Generates daily queue sequence
5. **`calculate_balance_impact(account_type, debit, credit)`**: Calculates accounting balance changes
6. **`has_feature(org_id, feature_key)`**: Checks if organization has access to feature
7. **`user_can_access_feature(user_id, feature_key, action)`**: Checks user permissions
8. **`use_loyalty_card_service(card_id, work_order_id, use_free_service)`**: Processes loyalty card usage
9. **`validate_loyalty_card_usage(card_id, org_id)`**: Validates card before usage
10. **`initialize_default_accounts(org_id)`**: Creates default chart of accounts
11. **`initialize_expense_categories(org_id)`**: Creates default expense categories
12. **`recalculate_all_account_balances(org_id)`**: Recalculates all account balances

### Database Triggers

Automated triggers maintain data integrity:

1. **`set_work_order_number()`**: Auto-assigns work order number on insert
2. **`set_queue_number()`**: Auto-assigns daily queue number
3. **`set_started_at()`**: Sets started timestamp when status = in_progress
4. **`set_transaction_number()`**: Auto-assigns transaction number
5. **`set_expense_number()`**: Auto-assigns expense number
6. **`update_updated_at_column()`**: Auto-updates updated_at timestamp
7. **`update_account_balance_on_transaction()`**: Updates account balances on transaction changes
8. **`auto_create_payment_transaction()`**: Creates accounting entries for payments
9. **`create_expense_accounting_entry()`**: Creates accounting entries for expenses
10. **`create_expense_approval_workflow()`**: Initiates approval workflow on expense submission
11. **`handle_expense_approval()`**: Processes approval/rejection and notifies users
12. **`update_invoice_status_on_payment()`**: Updates invoice status based on payments
13. **`handle_new_user()`**: Creates organization and default data on user signup

### Row-Level Security (RLS)

All tables use RLS policies to ensure data isolation:

- **Organization-level isolation**: Users can only access data from their organization
- **Permission-based access**: Actions (view, create, edit, delete) require specific permissions
- **Role-based restrictions**: Certain operations limited to admin/manager roles
- **Self-service rules**: Users can always update their own profile

Example policy:

```sql
-- Users can view accounts in their organization with permission
CREATE POLICY "Users can view accounts with permission"
ON accounts FOR SELECT
USING (
  organization_id = get_user_organization_id()
  AND user_can_access_feature(auth.uid(), 'accounting_system', 'view')
);
```

---

## Developer Guide

### Getting Started

#### Prerequisites

- Node.js 18+ or Bun
- Git

#### Installation

```bash
# Clone repository
git clone <repository-url>
cd kaleam-wash

# Install dependencies
npm install
# or
bun install

# Start development server
npm run dev
# or
bun run dev
```

The app will run on `http://localhost:8080`

### Environment Variables

The `.env` file is auto-generated by Lovable Cloud. **DO NOT EDIT MANUALLY**.

```env
VITE_SUPABASE_URL=<auto-generated>
VITE_SUPABASE_PUBLISHABLE_KEY=<auto-generated>
VITE_SUPABASE_PROJECT_ID=<auto-generated>
```

### Key Concepts

#### 1. Authentication Flow

Authentication is handled via Supabase Auth:

```typescript
// src/contexts/AuthContext.tsx
import { authService } from "@/lib/supabase";

// Sign in
await authService.signIn(email, password);

// Sign up
await authService.signUp(email, password, userData);

// Sign out
await authService.signOut();

// Get current user
const { user } = useAuth();
```

Protected routes use `ProtectedRoute` component:

```tsx
<Route path="/dashboard" element={
  <ProtectedRoute>
    <Dashboard />
  </ProtectedRoute>
} />
```

#### 2. Data Fetching with React Query

```typescript
// Example: Fetching customers
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const { data: customers, isLoading } = useQuery({
  queryKey: ["customers"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("customers")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data;
  },
});
```

#### 3. Internationalization (i18n)

Add translations to `src/locales/en.json` and `src/locales/ar.json`:

```json
{
  "common": {
    "save": "Save",
    "cancel": "Cancel"
  }
}
```

Use in components:

```tsx
import { useTranslation } from "react-i18next";

const { t } = useTranslation();

<Button>{t("common.save")}</Button>
```

Switch language:

```tsx
import { useTranslation } from "react-i18next";

const { i18n } = useTranslation();
i18n.changeLanguage('ar'); // or 'en'
```

#### 4. Form Handling

Forms use React Hook Form + Zod validation:

```tsx
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email"),
});

const form = useForm({
  resolver: zodResolver(formSchema),
  defaultValues: { name: "", email: "" },
});

const onSubmit = async (values) => {
  // Submit logic
};

<Form {...form}>
  <form onSubmit={form.handleSubmit(onSubmit)}>
    <FormField name="name" control={form.control} />
    <Button type="submit">Submit</Button>
  </form>
</Form>
```

#### 5. Design System

The project uses a semantic token system defined in `src/index.css` and `src/tailwind.config.ts`.

**DO NOT use direct colors like `text-white` or `bg-blue-500`.**

Use semantic tokens:

```tsx
// ✅ CORRECT
<div className="bg-primary text-primary-foreground">
<div className="bg-secondary text-secondary-foreground">
<div className="bg-muted text-muted-foreground">
<div className="border-border">

// ❌ WRONG
<div className="bg-blue-500 text-white">
<div className="bg-gray-100 text-black">
```

All colors must be HSL format in `index.css`:

```css
:root {
  --primary: 220 70% 50%;
  --primary-foreground: 0 0% 100%;
}
```

#### 6. Adding New Features

**Step 1: Database Changes**

If you need database changes, use Lovable's migration tool (never edit `types.ts` manually):

```sql
-- Example: Add new column
ALTER TABLE customers ADD COLUMN loyalty_points INTEGER DEFAULT 0;

-- Add RLS policy
CREATE POLICY "Users can view customers in their org"
ON customers FOR SELECT
USING (organization_id = get_user_organization_id());
```

**Step 2: Create Components**

Create focused, reusable components:

```tsx
// src/components/CustomerCard.tsx
import { Card } from "@/components/ui/card";

interface CustomerCardProps {
  customer: Customer;
}

export const CustomerCard = ({ customer }: CustomerCardProps) => {
  return (
    <Card>
      <h3>{customer.name}</h3>
      <p>{customer.phone}</p>
    </Card>
  );
};
```

**Step 3: Add Translations**

Update `src/locales/en.json` and `src/locales/ar.json`:

```json
{
  "customers": {
    "title": "Customers",
    "addNew": "Add New Customer"
  }
}
```

**Step 4: Create Page/Route**

Add route in `src/App.tsx`:

```tsx
<Route path="/customers" element={
  <ProtectedRoute>
    <Customers />
  </ProtectedRoute>
} />
```

#### 7. Permission System

Check permissions before showing UI:

```tsx
import { useFeatureAccess } from "@/hooks/useFeatureAccess";

const { canView, canCreate, canEdit, canDelete } = useFeatureAccess("customers");

{canCreate && <Button>Add Customer</Button>}
{canEdit && <Button>Edit</Button>}
```

#### 8. Loyalty Card Integration

Work orders automatically integrate with loyalty cards:

```typescript
// 1. Validate card before use
const { data: validation } = await supabase.rpc('validate_loyalty_card_usage', {
  _card_id: cardId,
  _organization_id: orgId
});

// 2. Create work order with loyalty card
await supabase.from('work_orders').insert({
  customer_id,
  service_id,
  loyalty_card_id: cardId,
  is_loyalty_service: useFreeService,
  // ... other fields
});

// 3. Process card usage (called automatically via trigger)
await supabase.rpc('use_loyalty_card_service', {
  _card_id: cardId,
  _work_order_id: workOrderId,
  _use_free_service: useFreeService
});
```

#### 9. Accounting System

The accounting system uses double-entry bookkeeping:

- **Assets & Expenses**: Debit increases, Credit decreases
- **Liabilities, Equity & Revenue**: Credit increases, Debit decreases

Transactions are automatically created for:

- Invoice payments (trigger: `auto_create_payment_transaction`)
- Expenses (trigger: `create_expense_accounting_entry`)

Account balances update automatically via `update_account_balance_on_transaction` trigger.

#### 10. Testing

Currently, there are no automated tests. Consider adding:

- Unit tests with Vitest
- Component tests with React Testing Library
- E2E tests with Playwright

---

## Deployment Guide

### Option 1: Deploy on Lovable (Recommended)

1. Click **Publish** button in Lovable editor
2. Click **Update** to deploy frontend changes
3. Backend (database, edge functions) deploys automatically

### Option 2: Self-Hosting

#### Requirements

- Node.js 18+ runtime environment
- Web server (Nginx, Apache, or CDN)
- Supabase project (existing one or create new)

#### Steps

**1. Build the project**

```bash
npm run build
# or
bun run build
```

This creates a `dist/` folder with production assets.

**2. Configure Environment Variables**

Create `.env.production`:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-anon-key
VITE_SUPABASE_PROJECT_ID=your-project-id
```

**3. Deploy Static Files**

Upload `dist/` contents to your web server:

**Nginx example:**

```nginx
server {
  listen 80;
  server_name yourdomain.com;
  root /var/www/kaleam-wash/dist;
  index index.html;

  location / {
    try_files $uri $uri/ /index.html;
  }
}
```

**Apache example (.htaccess):**

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /index.html [L]
</IfModule>
```

**4. Configure Supabase**

If using a new Supabase project:

a. Run migrations:

```bash
# Install Supabase CLI
npm install -g supabase

# Link project
supabase link --project-ref your-project-ref

# Apply migrations
supabase db push
```

b. Set up authentication providers in Supabase Dashboard → Authentication → Providers

c. Configure storage buckets:

- `vehicle-photos` (public)
- `company-logos` (public)
- `employee-avatars` (public)
- `expense-receipts` (private)

d. Deploy edge functions:

```bash
supabase functions deploy create-employee
```

**5. Configure CORS**

In Supabase Dashboard → Settings → API:

- Add your domain to allowed origins

**6. SSL Certificate**

Use Let's Encrypt for free SSL:

```bash
sudo certbot --nginx -d yourdomain.com
```

### Database Backup

Regular backups are crucial:

```bash
# Manual backup
supabase db dump -f backup.sql

# Restore
supabase db reset
psql -h db.your-project.supabase.co -U postgres -f backup.sql
```

### Performance Optimization

1. **Enable compression** (Nginx):

```nginx
gzip on;
gzip_types text/plain text/css application/json application/javascript text/xml application/xml;
```

2. **Cache static assets**:

```nginx
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
  expires 1y;
  add_header Cache-Control "public, immutable";
}
```

3. **Database indexes**: Already optimized in migrations

4. **CDN**: Use Cloudflare or similar for global distribution

### Monitoring

- **Supabase Dashboard**: Monitor database performance, API usage
- **Error Tracking**: Consider Sentry integration
- **Uptime Monitoring**: UptimeRobot, Pingdom, etc.

---

## User FAQ

### General Questions

**Q: What languages does the system support?**  
A: The system fully supports Arabic and English. You can switch languages using the language selector in the top navigation.

**Q: How do I reset my password?**  
A: Use the "Forgot Password" link on the login page. You'll receive a password reset email.

**Q: Can I use the system on mobile devices?**  
A: Yes, the system is fully responsive and works on tablets and smartphones.

**Q: How do I contact support?**  
A: Contact your system administrator or check the company settings for support information.

### Work Orders

**Q: How do I create a new work order?**  
A: Navigate to Work Orders → Create New, select customer and vehicle (or create new), choose services, assign technician, and submit.

**Q: What do the work order statuses mean?**

- **Waiting**: Order created, awaiting technician assignment
- **In Progress**: Technician is working on the order
- **Completed**: Service completed, ready for invoicing
- **Cancelled**: Order was cancelled

**Q: Can I edit a work order after creation?**  
A: Yes, you can edit work orders that are not yet completed. Click on the order and select Edit.

**Q: How do queue numbers work?**  
A: Queue numbers reset daily (1, 2, 3...) to track the order of service for the day.

### Customers & Vehicles

**Q: How do I add a new customer?**  
A: Go to Customers → Add New, fill in name and phone (required), add optional details, and save.

**Q: Can one customer have multiple vehicles?**  
A: Yes, you can add unlimited vehicles per customer.

**Q: How do I view customer history?**  
A: Open the customer details page to see all their work orders, invoices, and loyalty cards.

### Loyalty Cards

**Q: What types of loyalty cards are available?**

- **Prepaid Packages**: Customer buys X services in advance at a package price
- **Stamp Rewards**: Customer earns stamps with each visit, gets free service after X stamps

**Q: How do I sell a loyalty card?**  
A: Go to Customers → Select customer → Loyalty Cards → Sell New Card, choose card type, and complete payment.

**Q: Can customers have multiple loyalty cards?**  
A: Yes, if enabled by the administrator.

**Q: What happens when a card expires?**  
A: The system automatically marks expired cards. Unused services/stamps are forfeited unless refunded by admin.

**Q: How do I use a loyalty card for a service?**  
A: When creating a work order, the system automatically shows active cards. Select the card and choose whether to use a free service (stamp rewards) or consume from package (prepaid).

### Invoices & Payments

**Q: How do I create an invoice?**  
A: Invoices are created from completed work orders. Open the work order and click "Create Invoice".

**Q: Can I accept partial payments?**  
A: Yes, you can record multiple payments for an invoice. The status will show as "Partial" until fully paid.

**Q: What payment methods are supported?**  
A: Cash, Bank Transfer, Credit Card, and Cheque.

**Q: How do I print an invoice?**  
A: Open the invoice detail page and click the Print button.

**Q: Where do loyalty discounts appear on invoices?**  
A: Loyalty discounts are shown as a separate line item, showing the card used and amount saved.

### Expenses

**Q: How do I record an expense?**  
A: Go to Expenses → Add New, select category, enter amount and vendor details, upload receipt (optional), and submit.

**Q: What is the expense approval workflow?**  
A: Expenses go through multi-level approval based on amount thresholds set by admin. Higher amounts require higher-level approvers.

**Q: Can I edit an expense after submission?**  
A: You can edit expenses in "Draft" status. Once submitted for approval, only approvers can reject (allowing re-edit) or approve.

**Q: Who can approve expenses?**  
A: Expense approvers are configured by administrators based on approval levels and amount ranges.

### Accounting

**Q: How does the accounting system work?**  
A: The system uses double-entry accounting. Every payment and expense creates two transactions (debit and credit) to maintain balanced books.

**Q: Can I view account balances?**  
A: Yes, go to Accounts to see all accounts and their current balances. Click on an account to see transaction details (ledger).

**Q: What are the default accounts?**  
The system creates these accounts automatically:

- **1000s - Assets**: Cash, Bank, Accounts Receivable
- **2000s - Liabilities**: Accounts Payable
- **3000s - Equity**: Owner's Equity
- **4000s - Revenue**: Service Revenue
- **5000s - Expenses**: Salaries, Utilities, Supplies, Maintenance, Rent

**Q: Can I add custom accounts?**  
A: Yes, if you have the appropriate permissions, you can create new accounts under existing categories.

### Employees & Technicians

**Q: How do I add a new employee?**  
A: Go to Settings → Employees → Add New, fill in details, set role and permissions, and save. The employee will receive login credentials.

**Q: What are the different roles?**

- **Admin**: Full system access
- **Manager**: Most features, cannot modify system settings
- **Accountant**: Accounting, expenses, invoices
- **Receptionist**: Work orders, customers, invoices
- **Technician**: View assigned work orders only

**Q: How is technician performance tracked?**  
A: View technician performance in the Technicians section, showing completed orders, average time, and commissions earned.

**Q: How do commissions work?**  
A: Admins can enable commission for services and set commission percentage per technician. Commissions are calculated based on completed work orders.

### Reports & Dashboard

**Q: What reports are available?**  
A: The dashboard shows:

- Daily/monthly revenue
- Work order statistics
- Top services and technicians
- Expense breakdown
- Account balances
- Profit analysis

**Q: Can I export data?**  
A: Currently, you can export individual tables (customers, invoices, etc.) from their respective pages.

**Q: How do I view financial reports?**  
A: Go to Accounts → Transactions to view full transaction history. Use filters for custom date ranges.

### Settings & Configuration

**Q: How do I update company information?**  
A: Go to Settings → Company, update details, and save.

**Q: Can I customize the invoice template?**  
A: Yes, you can set invoice title and starting sequence number in Settings → Company.

**Q: How do I add new services?**  
A: Go to Settings → Services → Add New, set pricing for each vehicle type, and save.

**Q: Can I set different prices for different vehicle types?**  
A: Yes, each service has separate pricing for Sedan, SUV, Truck, and Motorcycle.

**Q: How do I configure tax?**  
A: Set the default tax percentage in Settings → Company. You can also override tax per service.

**Q: How do I manage user permissions?**  
A: Go to Settings → Employees, select a user, and configure their permissions for each feature.

### Troubleshooting

**Q: I can't see certain menu items. Why?**  
A: Your user role may not have permission to access those features. Contact your administrator.

**Q: The system is in the wrong language. How do I change it?**  
A: Click the language selector (العربية / English) in the top navigation bar.

**Q: I'm getting a "Permission Denied" error.**  
A: You don't have permission for that action. Contact your administrator to update your permissions.

**Q: Data is not loading. What should I do?**  
A: Check your internet connection. If the problem persists, refresh the page or contact support.

**Q: How do I report a bug?**  
A: Contact your system administrator with details about what happened and when.

**Q: Can I undo a deleted item?**  
A: Most deletions are soft-deletes (marked as deleted but not removed). Contact your administrator to restore deleted items.

---

## Maintenance & Updates

### Regular Maintenance Tasks

1. **Database Backups**: Weekly automated backups (if self-hosting)
2. **Review RLS Policies**: Quarterly security audit
3. **Clear Old Notifications**: Monthly cleanup of read notifications
4. **Archive Old Work Orders**: Yearly archival of completed orders
5. **Update Dependencies**: Monthly check for security updates

### Updating the System

When making changes, update this documentation:

1. **Database Changes**: Document new tables/columns in [Database Schema](#database-schema)
2. **New Features**: Add to [Key Features](#key-features) and [User FAQ](#user-faq)
3. **API Changes**: Update [Developer Guide](#developer-guide)
4. **Deployment Changes**: Update [Deployment Guide](#deployment-guide)

### Version History

- **v1.0.0** (2025): Initial release
  - Work order management
  - Customer & vehicle management
  - Loyalty card system (prepaid packages & stamp rewards)
  - Invoice & payment processing
  - Expense management with multi-level approval
  - Complete accounting system with double-entry bookkeeping
  - Employee management with roles & permissions
  - Multi-language support (Arabic/English)
  - Dashboard with analytics

---

## Contributing

When contributing to this project:

1. Follow the existing code style
2. Write meaningful commit messages
3. Test thoroughly before submitting
4. Update translations in both `en.json` and `ar.json`
5. Update this documentation for significant changes
6. Follow the [Developer Guide](#developer-guide) conventions

---

## License

[Add your license information here]

---

## Support

For technical support or questions:

- **Documentation**: Refer to this document
- **System Administrator**: [Contact information]
- **Developer**: [Contact information]

---

**Last Updated:** 2025  
**Document Version:** 1.0.0  
**Maintained By:** Development Team
