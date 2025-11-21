-- =====================================================
-- Phase 1: Enhanced SaaS Features & Accounting System
-- =====================================================

-- 1. Create ENUMs
-- =====================================================

-- Account types enum
create type public.account_type as enum ('asset', 'liability', 'equity', 'revenue', 'expense');

-- Transaction types enum
create type public.transaction_type as enum ('invoice_payment', 'expense', 'adjustment', 'opening_balance', 'transfer');

-- Transaction status enum
create type public.transaction_status as enum ('draft', 'pending', 'approved', 'rejected');

-- Payment method enum (expand existing)
create type public.payment_method_type as enum ('cash', 'bank_transfer', 'cheque', 'credit_card');

-- Expense status enum
create type public.expense_status as enum ('draft', 'pending_approval', 'approved', 'rejected', 'paid');

-- Feature category enum
create type public.feature_category as enum ('financial', 'operations', 'reports', 'management', 'settings');

-- 2. Create Features System Tables
-- =====================================================

-- Features table
create table public.features (
  id uuid not null default gen_random_uuid() primary key,
  feature_key text not null unique,
  feature_name text not null,
  feature_name_ar text not null,
  description text,
  description_ar text,
  category feature_category not null default 'operations',
  is_active boolean not null default true,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

alter table public.features enable row level security;

-- Subscription features mapping
create table public.subscription_features (
  id uuid not null default gen_random_uuid() primary key,
  subscription_tier text not null,
  feature_id uuid not null references public.features(id) on delete cascade,
  is_enabled boolean not null default true,
  limit_value integer,
  created_at timestamp with time zone not null default now(),
  unique(subscription_tier, feature_id)
);

alter table public.subscription_features enable row level security;

-- User permissions table
create table public.user_permissions (
  id uuid not null default gen_random_uuid() primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  feature_id uuid not null references public.features(id) on delete cascade,
  can_view boolean not null default false,
  can_create boolean not null default false,
  can_edit boolean not null default false,
  can_delete boolean not null default false,
  can_approve boolean default false,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  unique(user_id, feature_id)
);

alter table public.user_permissions enable row level security;

-- 3. Update Subscriptions Table
-- =====================================================

alter table public.subscriptions
add column if not exists max_users integer default 5,
add column if not exists max_invoices_per_month integer default 100,
add column if not exists max_work_orders_per_month integer default 100,
add column if not exists features_config jsonb default '{}'::jsonb;

-- 4. Create Accounting System Tables
-- =====================================================

-- Accounts (Chart of Accounts)
create table public.accounts (
  id uuid not null default gen_random_uuid() primary key,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  account_code text not null,
  account_name text not null,
  account_name_ar text not null,
  account_type account_type not null,
  parent_account_id uuid references public.accounts(id) on delete set null,
  is_active boolean not null default true,
  is_system_account boolean not null default false,
  opening_balance numeric(15,2) not null default 0,
  current_balance numeric(15,2) not null default 0,
  description text,
  description_ar text,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  unique(organization_id, account_code)
);

alter table public.accounts enable row level security;

-- Create index for better performance
create index idx_accounts_org_type on public.accounts(organization_id, account_type);
create index idx_accounts_parent on public.accounts(parent_account_id);

-- Transactions (General Ledger)
create table public.transactions (
  id uuid not null default gen_random_uuid() primary key,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  transaction_number text not null,
  transaction_date date not null default current_date,
  transaction_type transaction_type not null,
  reference_type text,
  reference_id uuid,
  account_id uuid not null references public.accounts(id) on delete restrict,
  debit_amount numeric(15,2) not null default 0,
  credit_amount numeric(15,2) not null default 0,
  description text not null,
  description_ar text,
  notes text,
  status transaction_status not null default 'approved',
  created_by uuid references auth.users(id),
  approved_by uuid references auth.users(id),
  approved_at timestamp with time zone,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  unique(organization_id, transaction_number)
);

alter table public.transactions enable row level security;

-- Create indexes for better performance
create index idx_transactions_org_date on public.transactions(organization_id, transaction_date desc);
create index idx_transactions_account on public.transactions(account_id);
create index idx_transactions_reference on public.transactions(reference_type, reference_id);

-- Expenses
create table public.expenses (
  id uuid not null default gen_random_uuid() primary key,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  expense_number text not null,
  expense_date date not null default current_date,
  expense_category_id uuid not null references public.accounts(id) on delete restrict,
  amount numeric(15,2) not null,
  payment_method payment_method_type not null default 'cash',
  paid_from_account_id uuid not null references public.accounts(id) on delete restrict,
  vendor_name text,
  vendor_phone text,
  description text not null,
  description_ar text,
  receipt_url text,
  notes text,
  status expense_status not null default 'draft',
  created_by uuid references auth.users(id),
  approved_by uuid references auth.users(id),
  approved_at timestamp with time zone,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  unique(organization_id, expense_number)
);

alter table public.expenses enable row level security;

-- Create indexes
create index idx_expenses_org_date on public.expenses(organization_id, expense_date desc);
create index idx_expenses_category on public.expenses(expense_category_id);

-- 5. Update Payments Table
-- =====================================================

alter table public.payments
add column if not exists payment_account_id uuid references public.accounts(id),
add column if not exists payment_reference text,
add column if not exists transaction_id uuid;

-- 6. Helper Functions
-- =====================================================

-- Function: Check if organization has a feature
create or replace function public.has_feature(
  _organization_id uuid,
  _feature_key text
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from subscriptions s
    inner join subscription_features sf on s.tier = sf.subscription_tier
    inner join features f on sf.feature_id = f.id
    where s.organization_id = _organization_id
      and s.is_active = true
      and f.feature_key = _feature_key
      and sf.is_enabled = true
      and f.is_active = true
  );
$$;

-- Function: Check if user can access feature with specific action
create or replace function public.user_can_access_feature(
  _user_id uuid,
  _feature_key text,
  _action text
)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  _org_id uuid;
  _has_org_feature boolean;
  _user_permission boolean;
  _is_admin boolean;
begin
  -- Get user's organization
  select organization_id into _org_id
  from profiles
  where id = _user_id;
  
  if _org_id is null then
    return false;
  end if;
  
  -- Check if user is admin (admins have all permissions)
  select exists(
    select 1 from user_roles 
    where user_id = _user_id and role = 'admin'
  ) into _is_admin;
  
  if _is_admin then
    return true;
  end if;
  
  -- Check if organization has the feature
  _has_org_feature := public.has_feature(_org_id, _feature_key);
  
  if not _has_org_feature then
    return false;
  end if;
  
  -- Check user's specific permission
  select 
    case 
      when _action = 'view' then can_view
      when _action = 'create' then can_create
      when _action = 'edit' then can_edit
      when _action = 'delete' then can_delete
      when _action = 'approve' then coalesce(can_approve, false)
      else false
    end into _user_permission
  from user_permissions up
  inner join features f on up.feature_id = f.id
  where up.user_id = _user_id
    and f.feature_key = _feature_key;
  
  return coalesce(_user_permission, false);
end;
$$;

-- Function: Generate transaction number
create or replace function public.generate_transaction_number(org_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  current_year text;
  current_month text;
  sequence_num int;
  new_number text;
begin
  current_year := to_char(now(), 'YY');
  current_month := to_char(now(), 'MM');
  
  select coalesce(max(
    cast(split_part(transaction_number, '-', 4) as int)
  ), 0) + 1
  into sequence_num
  from transactions
  where organization_id = org_id
    and transaction_number like 'TR-' || current_year || '-' || current_month || '-%';
  
  new_number := 'TR-' || current_year || '-' || current_month || '-' || 
                lpad(sequence_num::text, 5, '0');
  
  return new_number;
end;
$$;

-- Function: Generate expense number
create or replace function public.generate_expense_number(org_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  current_year text;
  current_month text;
  sequence_num int;
  new_number text;
begin
  current_year := to_char(now(), 'YY');
  current_month := to_char(now(), 'MM');
  
  select coalesce(max(
    cast(split_part(expense_number, '-', 4) as int)
  ), 0) + 1
  into sequence_num
  from expenses
  where organization_id = org_id
    and expense_number like 'EXP-' || current_year || '-' || current_month || '-%';
  
  new_number := 'EXP-' || current_year || '-' || current_month || '-' || 
                lpad(sequence_num::text, 5, '0');
  
  return new_number;
end;
$$;

-- 7. Triggers
-- =====================================================

-- Set transaction number trigger
create or replace function public.set_transaction_number()
returns trigger
language plpgsql
as $$
begin
  if new.transaction_number is null or new.transaction_number = '' then
    new.transaction_number := public.generate_transaction_number(new.organization_id);
  end if;
  return new;
end;
$$;

create trigger set_transaction_number_trigger
before insert on public.transactions
for each row
execute function public.set_transaction_number();

-- Set expense number trigger
create or replace function public.set_expense_number()
returns trigger
language plpgsql
as $$
begin
  if new.expense_number is null or new.expense_number = '' then
    new.expense_number := public.generate_expense_number(new.organization_id);
  end if;
  return new;
end;
$$;

create trigger set_expense_number_trigger
before insert on public.expenses
for each row
execute function public.set_expense_number();

-- Update updated_at triggers
create trigger update_features_updated_at
before update on public.features
for each row
execute function public.update_updated_at_column();

create trigger update_user_permissions_updated_at
before update on public.user_permissions
for each row
execute function public.update_updated_at_column();

create trigger update_accounts_updated_at
before update on public.accounts
for each row
execute function public.update_updated_at_column();

create trigger update_transactions_updated_at
before update on public.transactions
for each row
execute function public.update_updated_at_column();

create trigger update_expenses_updated_at
before update on public.expenses
for each row
execute function public.update_updated_at_column();

-- Auto create payment transaction trigger
create or replace function public.auto_create_payment_transaction()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  _ar_account_id uuid;
  _payment_account_id uuid;
begin
  -- Only create transactions if payment_account_id is set
  if new.payment_account_id is null then
    return new;
  end if;
  
  -- Find Accounts Receivable account
  select id into _ar_account_id
  from accounts
  where organization_id = new.organization_id
    and account_code = '1300'
    and is_system_account = true
  limit 1;
  
  if _ar_account_id is null then
    raise exception 'Accounts Receivable account not found';
  end if;
  
  -- Debit: Cash/Bank account
  insert into transactions (
    organization_id,
    transaction_date,
    transaction_type,
    reference_type,
    reference_id,
    account_id,
    debit_amount,
    credit_amount,
    description,
    description_ar,
    created_by,
    status
  ) values (
    new.organization_id,
    new.payment_date::date,
    'invoice_payment',
    'payment',
    new.id,
    new.payment_account_id,
    new.amount,
    0,
    'Payment received for invoice #' || (select invoice_number from invoices where id = new.invoice_id),
    'دفعة مستلمة للفاتورة رقم ' || (select invoice_number from invoices where id = new.invoice_id),
    new.organization_id,
    'approved'
  );
  
  -- Credit: Accounts Receivable
  insert into transactions (
    organization_id,
    transaction_date,
    transaction_type,
    reference_type,
    reference_id,
    account_id,
    debit_amount,
    credit_amount,
    description,
    description_ar,
    created_by,
    status
  ) values (
    new.organization_id,
    new.payment_date::date,
    'invoice_payment',
    'payment',
    new.id,
    _ar_account_id,
    0,
    new.amount,
    'Payment received for invoice #' || (select invoice_number from invoices where id = new.invoice_id),
    'دفعة مستلمة للفاتورة رقم ' || (select invoice_number from invoices where id = new.invoice_id),
    new.organization_id,
    'approved'
  );
  
  -- Update account balances
  update accounts set current_balance = current_balance + new.amount
  where id = new.payment_account_id;
  
  update accounts set current_balance = current_balance - new.amount
  where id = _ar_account_id;
  
  return new;
end;
$$;

create trigger on_payment_created
after insert on public.payments
for each row
execute function public.auto_create_payment_transaction();

-- 8. RLS Policies
-- =====================================================

-- Features policies (admin only)
create policy "Admins can manage features"
on public.features
for all
using (has_role(auth.uid(), 'admin'));

-- Subscription features policies (admin only)
create policy "Admins can manage subscription features"
on public.subscription_features
for all
using (has_role(auth.uid(), 'admin'));

-- User permissions policies
create policy "Users can view their own permissions"
on public.user_permissions
for select
using (user_id = auth.uid());

create policy "Admins can manage user permissions"
on public.user_permissions
for all
using (
  organization_id = get_user_organization_id()
  and has_role(auth.uid(), 'admin')
);

-- Accounts policies
create policy "Users can view accounts with permission"
on public.accounts
for select
using (
  organization_id = get_user_organization_id()
  and user_can_access_feature(auth.uid(), 'accounting_system', 'view')
);

create policy "Users can create accounts with permission"
on public.accounts
for insert
with check (
  organization_id = get_user_organization_id()
  and user_can_access_feature(auth.uid(), 'accounting_system', 'create')
);

create policy "Users can update accounts with permission"
on public.accounts
for update
using (
  organization_id = get_user_organization_id()
  and user_can_access_feature(auth.uid(), 'accounting_system', 'edit')
  and is_system_account = false
);

create policy "Users can delete accounts with permission"
on public.accounts
for delete
using (
  organization_id = get_user_organization_id()
  and user_can_access_feature(auth.uid(), 'accounting_system', 'delete')
  and is_system_account = false
);

-- Transactions policies
create policy "Users can view transactions with permission"
on public.transactions
for select
using (
  organization_id = get_user_organization_id()
  and user_can_access_feature(auth.uid(), 'accounting_system', 'view')
);

create policy "Users can create transactions with permission"
on public.transactions
for insert
with check (
  organization_id = get_user_organization_id()
  and user_can_access_feature(auth.uid(), 'accounting_system', 'create')
);

create policy "Users can update transactions with permission"
on public.transactions
for update
using (
  organization_id = get_user_organization_id()
  and user_can_access_feature(auth.uid(), 'accounting_system', 'edit')
);

create policy "Users can delete transactions with permission"
on public.transactions
for delete
using (
  organization_id = get_user_organization_id()
  and user_can_access_feature(auth.uid(), 'accounting_system', 'delete')
  and status = 'draft'
);

-- Expenses policies
create policy "Users can view expenses with permission"
on public.expenses
for select
using (
  organization_id = get_user_organization_id()
  and user_can_access_feature(auth.uid(), 'accounting_system', 'view')
);

create policy "Users can create expenses with permission"
on public.expenses
for insert
with check (
  organization_id = get_user_organization_id()
  and user_can_access_feature(auth.uid(), 'accounting_system', 'create')
);

create policy "Users can update expenses with permission"
on public.expenses
for update
using (
  organization_id = get_user_organization_id()
  and user_can_access_feature(auth.uid(), 'accounting_system', 'edit')
);

create policy "Users can delete expenses with permission"
on public.expenses
for delete
using (
  organization_id = get_user_organization_id()
  and user_can_access_feature(auth.uid(), 'accounting_system', 'delete')
  and status in ('draft', 'rejected')
);

-- 9. Seed Data
-- =====================================================

-- Insert core features
insert into public.features (feature_key, feature_name, feature_name_ar, description, description_ar, category) values
('accounting_system', 'Accounting System', 'النظام المحاسبي', 'Full accounting system with chart of accounts, transactions, and reports', 'نظام محاسبي كامل مع دليل الحسابات والمعاملات والتقارير', 'financial'),
('advanced_reports', 'Advanced Reports', 'التقارير المتقدمة', 'Advanced financial and operational reports with export capabilities', 'تقارير مالية وتشغيلية متقدمة مع إمكانية التصدير', 'reports'),
('employee_management', 'Employee Management', 'إدارة الموظفين', 'Manage employees, roles, and permissions', 'إدارة الموظفين والأدوار والصلاحيات', 'management'),
('customer_management', 'Customer Management', 'إدارة العملاء', 'Advanced customer management with history and loyalty programs', 'إدارة متقدمة للعملاء مع السجل وبرامج الولاء', 'operations'),
('inventory_management', 'Inventory Management', 'إدارة المخزون', 'Track inventory, supplies, and automatic reorder', 'تتبع المخزون والمواد مع إعادة الطلب التلقائي', 'operations'),
('multi_branch', 'Multi-Branch', 'متعدد الفروع', 'Manage multiple branches and locations', 'إدارة عدة فروع ومواقع', 'management');

-- Link features to subscription tiers
insert into public.subscription_features (subscription_tier, feature_id, is_enabled, limit_value)
select 'free', id, 
  case 
    when feature_key in ('customer_management', 'employee_management') then true
    else false
  end,
  case 
    when feature_key = 'employee_management' then 2
    when feature_key = 'customer_management' then 50
    else null
  end
from public.features;

insert into public.subscription_features (subscription_tier, feature_id, is_enabled, limit_value)
select 'basic', id,
  case 
    when feature_key in ('accounting_system', 'customer_management', 'employee_management', 'advanced_reports') then true
    else false
  end,
  case 
    when feature_key = 'employee_management' then 5
    when feature_key = 'customer_management' then 200
    else null
  end
from public.features;

insert into public.subscription_features (subscription_tier, feature_id, is_enabled, limit_value)
select 'premium', id, true,
  case 
    when feature_key = 'employee_management' then 20
    when feature_key = 'customer_management' then 1000
    when feature_key = 'multi_branch' then 3
    else null
  end
from public.features;

insert into public.subscription_features (subscription_tier, feature_id, is_enabled, limit_value)
select 'enterprise', id, true, null
from public.features;

-- Create default chart of accounts for each organization
-- This will be done via a function that can be called when needed
create or replace function public.initialize_default_accounts(org_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  -- 1000 - Assets
  insert into accounts (organization_id, account_code, account_name, account_name_ar, account_type, is_system_account) values
  (org_id, '1000', 'Assets', 'الأصول', 'asset', true),
  (org_id, '1100', 'Cash', 'الصندوق', 'asset', true),
  (org_id, '1200', 'Bank', 'البنك', 'asset', true),
  (org_id, '1300', 'Accounts Receivable', 'العملاء', 'asset', true);
  
  -- Set parent for sub-accounts
  update accounts set parent_account_id = (select id from accounts where organization_id = org_id and account_code = '1000')
  where organization_id = org_id and account_code in ('1100', '1200', '1300');
  
  -- 2000 - Liabilities
  insert into accounts (organization_id, account_code, account_name, account_name_ar, account_type, is_system_account) values
  (org_id, '2000', 'Liabilities', 'الخصوم', 'liability', true),
  (org_id, '2100', 'Accounts Payable', 'الموردين', 'liability', true);
  
  update accounts set parent_account_id = (select id from accounts where organization_id = org_id and account_code = '2000')
  where organization_id = org_id and account_code = '2100';
  
  -- 3000 - Equity
  insert into accounts (organization_id, account_code, account_name, account_name_ar, account_type, is_system_account) values
  (org_id, '3000', 'Owner Equity', 'حقوق الملكية', 'equity', true);
  
  -- 4000 - Revenue
  insert into accounts (organization_id, account_code, account_name, account_name_ar, account_type, is_system_account) values
  (org_id, '4000', 'Revenue', 'الإيرادات', 'revenue', true),
  (org_id, '4100', 'Service Revenue', 'إيرادات الخدمات', 'revenue', true);
  
  update accounts set parent_account_id = (select id from accounts where organization_id = org_id and account_code = '4000')
  where organization_id = org_id and account_code = '4100';
  
  -- 5000 - Expenses
  insert into accounts (organization_id, account_code, account_name, account_name_ar, account_type, is_system_account) values
  (org_id, '5000', 'Expenses', 'المصاريف', 'expense', true),
  (org_id, '5100', 'Salaries', 'الرواتب', 'expense', false),
  (org_id, '5200', 'Utilities', 'كهرباء وماء', 'expense', false),
  (org_id, '5300', 'Supplies', 'مواد تنظيف', 'expense', false),
  (org_id, '5400', 'Maintenance', 'صيانة', 'expense', false),
  (org_id, '5500', 'Rent', 'إيجار', 'expense', false);
  
  update accounts set parent_account_id = (select id from accounts where organization_id = org_id and account_code = '5000')
  where organization_id = org_id and account_code in ('5100', '5200', '5300', '5400', '5500');
end;
$$;