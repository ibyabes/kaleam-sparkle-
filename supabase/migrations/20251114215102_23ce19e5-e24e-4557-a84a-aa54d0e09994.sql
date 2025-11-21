-- Function to handle new user registration
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_org_id UUID;
BEGIN
  -- Create organization first
  INSERT INTO public.organizations (
    company_name,
    phone,
    email,
    country,
    city,
    address
  ) VALUES (
    COALESCE(NEW.raw_user_meta_data->>'company_name', 'My Company'),
    NEW.raw_user_meta_data->>'phone',
    NEW.email,
    NEW.raw_user_meta_data->>'country',
    NEW.raw_user_meta_data->>'city',
    NEW.raw_user_meta_data->>'address'
  )
  RETURNING id INTO new_org_id;

  -- Create profile linked to organization
  INSERT INTO public.profiles (
    id,
    organization_id,
    full_name,
    phone,
    role
  ) VALUES (
    NEW.id,
    new_org_id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'phone',
    'admin'
  );

  -- Add admin role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'admin');

  -- Create default subscription
  INSERT INTO public.subscriptions (
    organization_id,
    tier,
    end_date
  ) VALUES (
    new_org_id,
    'free',
    NOW() + INTERVAL '30 days'
  );

  RETURN NEW;
END;
$$;

-- Trigger to run on user creation
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();