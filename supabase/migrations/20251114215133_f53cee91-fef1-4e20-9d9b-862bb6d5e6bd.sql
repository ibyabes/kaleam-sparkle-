-- Fix the search_path warning by recreating the handle_new_user function with proper search_path
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public, auth
AS $$
DECLARE
  new_org_id UUID;
BEGIN
  INSERT INTO public.organizations (company_name, phone, email, country, city, address)
  VALUES (
    COALESCE(NEW.raw_user_meta_data->>'company_name', 'My Company'),
    NEW.raw_user_meta_data->>'phone',
    NEW.email,
    NEW.raw_user_meta_data->>'country',
    NEW.raw_user_meta_data->>'city',
    NEW.raw_user_meta_data->>'address'
  ) RETURNING id INTO new_org_id;

  INSERT INTO public.profiles (id, organization_id, full_name, phone, role)
  VALUES (NEW.id, new_org_id, NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'phone', 'admin');

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin');
  
  INSERT INTO public.subscriptions (organization_id, tier, end_date)
  VALUES (new_org_id, 'free', NOW() + INTERVAL '30 days');

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();