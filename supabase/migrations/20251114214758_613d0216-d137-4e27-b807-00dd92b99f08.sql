-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create app_role enum for user roles
CREATE TYPE public.app_role AS ENUM ('admin', 'receptionist', 'technician', 'accountant', 'manager', 'supervisor');

-- Create salary_type enum
CREATE TYPE public.salary_type AS ENUM ('monthly', 'daily', 'hourly');

-- Organizations table (multi-tenant root)
CREATE TABLE public.organizations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_name TEXT NOT NULL,
  address TEXT,
  phone TEXT,
  mobile TEXT,
  email TEXT,
  tax_number TEXT,
  google_maps_link TEXT,
  invoice_sequence_start INTEGER DEFAULT 1,
  invoice_title TEXT DEFAULT 'فاتورة',
  logo_url TEXT,
  country TEXT,
  city TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  is_deleted BOOLEAN DEFAULT FALSE
);

-- Enable RLS
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

-- Profiles table (extends auth.users with organization link)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  full_name TEXT,
  phone TEXT,
  address TEXT,
  role public.app_role DEFAULT 'admin',
  salary_type public.salary_type,
  salary_value DECIMAL(10,2),
  commission_enabled BOOLEAN DEFAULT FALSE,
  commission_percentage DECIMAL(5,2),
  username TEXT UNIQUE,
  pin TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- User roles table (separate for security)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE(user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Activities table (business types)
CREATE TABLE public.activities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;

-- Service groups table
CREATE TABLE public.service_groups (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  icon TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.service_groups ENABLE ROW LEVEL SECURITY;

-- Services table
CREATE TABLE public.services (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  group_id UUID REFERENCES public.service_groups(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  sedan_price DECIMAL(10,2),
  suv_price DECIMAL(10,2),
  motorcycle_price DECIMAL(10,2),
  truck_price DECIMAL(10,2),
  estimated_time INTEGER, -- in minutes
  tax_percentage DECIMAL(5,2) DEFAULT 0,
  commission_enabled BOOLEAN DEFAULT TRUE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;

-- Customers table
CREATE TABLE public.customers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  name TEXT,
  phone TEXT NOT NULL,
  email TEXT,
  address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  is_deleted BOOLEAN DEFAULT FALSE
);

ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

-- Vehicles table
CREATE TABLE public.vehicles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE NOT NULL,
  plate_number TEXT,
  vehicle_type TEXT, -- sedan, suv, motorcycle, truck
  photo_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;

-- Work orders table
CREATE TABLE public.work_orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE NOT NULL,
  vehicle_id UUID REFERENCES public.vehicles(id) ON DELETE CASCADE,
  service_id UUID REFERENCES public.services(id) ON DELETE SET NULL NOT NULL,
  technician_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status TEXT DEFAULT 'waiting', -- waiting, in_progress, completed, cancelled
  estimated_completion TIMESTAMPTZ,
  actual_completion TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.work_orders ENABLE ROW LEVEL SECURITY;

-- Invoices table
CREATE TABLE public.invoices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  invoice_number TEXT NOT NULL,
  customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE NOT NULL,
  work_order_id UUID REFERENCES public.work_orders(id) ON DELETE SET NULL,
  subtotal DECIMAL(10,2) NOT NULL,
  tax_amount DECIMAL(10,2) DEFAULT 0,
  total_amount DECIMAL(10,2) NOT NULL,
  status TEXT DEFAULT 'pending', -- pending, paid, cancelled
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

-- Payments table
CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  invoice_id UUID REFERENCES public.invoices(id) ON DELETE CASCADE NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  payment_method TEXT, -- cash, card, transfer
  payment_date TIMESTAMPTZ DEFAULT NOW(),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- Subscriptions table
CREATE TABLE public.subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  tier TEXT DEFAULT 'free', -- free, basic, premium
  start_date TIMESTAMPTZ DEFAULT NOW(),
  end_date TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

-- Service packages table
CREATE TABLE public.service_packages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  valid_from DATE NOT NULL,
  valid_to DATE NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.service_packages ENABLE ROW LEVEL SECURITY;

-- Package services junction table
CREATE TABLE public.package_services (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  package_id UUID REFERENCES public.service_packages(id) ON DELETE CASCADE NOT NULL,
  service_id UUID REFERENCES public.services(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.package_services ENABLE ROW LEVEL SECURITY;

-- Function to get user's organization
CREATE OR REPLACE FUNCTION public.get_user_organization_id()
RETURNS UUID
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT organization_id FROM public.profiles WHERE id = auth.uid();
$$;

-- Function to check if user has role
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
$$;

-- RLS Policies for Organizations
CREATE POLICY "Users can view their own organization"
  ON public.organizations FOR SELECT
  USING (id = public.get_user_organization_id());

CREATE POLICY "Users can update their own organization"
  ON public.organizations FOR UPDATE
  USING (id = public.get_user_organization_id());

-- RLS Policies for Profiles
CREATE POLICY "Users can view profiles in their organization"
  ON public.profiles FOR SELECT
  USING (organization_id = public.get_user_organization_id());

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid());

CREATE POLICY "Admins can insert profiles"
  ON public.profiles FOR INSERT
  WITH CHECK (organization_id = public.get_user_organization_id());

-- RLS Policies for other tables (standard multi-tenant pattern)
CREATE POLICY "org_select" ON public.activities FOR SELECT
  USING (organization_id = public.get_user_organization_id());
CREATE POLICY "org_insert" ON public.activities FOR INSERT
  WITH CHECK (organization_id = public.get_user_organization_id());
CREATE POLICY "org_update" ON public.activities FOR UPDATE
  USING (organization_id = public.get_user_organization_id());
CREATE POLICY "org_delete" ON public.activities FOR DELETE
  USING (organization_id = public.get_user_organization_id());

CREATE POLICY "org_select" ON public.service_groups FOR SELECT
  USING (organization_id = public.get_user_organization_id());
CREATE POLICY "org_insert" ON public.service_groups FOR INSERT
  WITH CHECK (organization_id = public.get_user_organization_id());
CREATE POLICY "org_update" ON public.service_groups FOR UPDATE
  USING (organization_id = public.get_user_organization_id());
CREATE POLICY "org_delete" ON public.service_groups FOR DELETE
  USING (organization_id = public.get_user_organization_id());

CREATE POLICY "org_select" ON public.services FOR SELECT
  USING (organization_id = public.get_user_organization_id());
CREATE POLICY "org_insert" ON public.services FOR INSERT
  WITH CHECK (organization_id = public.get_user_organization_id());
CREATE POLICY "org_update" ON public.services FOR UPDATE
  USING (organization_id = public.get_user_organization_id());
CREATE POLICY "org_delete" ON public.services FOR DELETE
  USING (organization_id = public.get_user_organization_id());

CREATE POLICY "org_select" ON public.customers FOR SELECT
  USING (organization_id = public.get_user_organization_id());
CREATE POLICY "org_insert" ON public.customers FOR INSERT
  WITH CHECK (organization_id = public.get_user_organization_id());
CREATE POLICY "org_update" ON public.customers FOR UPDATE
  USING (organization_id = public.get_user_organization_id());
CREATE POLICY "org_delete" ON public.customers FOR DELETE
  USING (organization_id = public.get_user_organization_id());

CREATE POLICY "org_select" ON public.vehicles FOR SELECT
  USING (organization_id = public.get_user_organization_id());
CREATE POLICY "org_insert" ON public.vehicles FOR INSERT
  WITH CHECK (organization_id = public.get_user_organization_id());
CREATE POLICY "org_update" ON public.vehicles FOR UPDATE
  USING (organization_id = public.get_user_organization_id());
CREATE POLICY "org_delete" ON public.vehicles FOR DELETE
  USING (organization_id = public.get_user_organization_id());

CREATE POLICY "org_select" ON public.work_orders FOR SELECT
  USING (organization_id = public.get_user_organization_id());
CREATE POLICY "org_insert" ON public.work_orders FOR INSERT
  WITH CHECK (organization_id = public.get_user_organization_id());
CREATE POLICY "org_update" ON public.work_orders FOR UPDATE
  USING (organization_id = public.get_user_organization_id());
CREATE POLICY "org_delete" ON public.work_orders FOR DELETE
  USING (organization_id = public.get_user_organization_id());

CREATE POLICY "org_select" ON public.invoices FOR SELECT
  USING (organization_id = public.get_user_organization_id());
CREATE POLICY "org_insert" ON public.invoices FOR INSERT
  WITH CHECK (organization_id = public.get_user_organization_id());
CREATE POLICY "org_update" ON public.invoices FOR UPDATE
  USING (organization_id = public.get_user_organization_id());
CREATE POLICY "org_delete" ON public.invoices FOR DELETE
  USING (organization_id = public.get_user_organization_id());

CREATE POLICY "org_select" ON public.payments FOR SELECT
  USING (organization_id = public.get_user_organization_id());
CREATE POLICY "org_insert" ON public.payments FOR INSERT
  WITH CHECK (organization_id = public.get_user_organization_id());

CREATE POLICY "org_select" ON public.subscriptions FOR SELECT
  USING (organization_id = public.get_user_organization_id());
CREATE POLICY "org_insert" ON public.subscriptions FOR INSERT
  WITH CHECK (organization_id = public.get_user_organization_id());
CREATE POLICY "org_update" ON public.subscriptions FOR UPDATE
  USING (organization_id = public.get_user_organization_id());

CREATE POLICY "org_select" ON public.service_packages FOR SELECT
  USING (organization_id = public.get_user_organization_id());
CREATE POLICY "org_insert" ON public.service_packages FOR INSERT
  WITH CHECK (organization_id = public.get_user_organization_id());
CREATE POLICY "org_update" ON public.service_packages FOR UPDATE
  USING (organization_id = public.get_user_organization_id());
CREATE POLICY "org_delete" ON public.service_packages FOR DELETE
  USING (organization_id = public.get_user_organization_id());

-- Trigger function to update updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers for updated_at
CREATE TRIGGER update_organizations_updated_at BEFORE UPDATE ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_services_updated_at BEFORE UPDATE ON public.services
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_customers_updated_at BEFORE UPDATE ON public.customers
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_vehicles_updated_at BEFORE UPDATE ON public.vehicles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_work_orders_updated_at BEFORE UPDATE ON public.work_orders
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_invoices_updated_at BEFORE UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_service_packages_updated_at BEFORE UPDATE ON public.service_packages
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();