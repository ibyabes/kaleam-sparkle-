-- Fix handle_new_user trigger to remove incorrect ON CONFLICT

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $function$
DECLARE
  new_org_id UUID;
  provided_org_id UUID;
BEGIN
  -- Check if this is an employee being created (has organization_id in metadata)
  provided_org_id := (NEW.raw_user_meta_data->>'organization_id')::uuid;
  
  IF provided_org_id IS NOT NULL THEN
    -- Employee path: just create profile, no new organization or admin role
    INSERT INTO public.profiles (id, organization_id, full_name, phone)
    VALUES (
      NEW.id,
      provided_org_id,
      NEW.raw_user_meta_data->>'full_name',
      NEW.raw_user_meta_data->>'phone'
    );
    
    -- Create a default technician role (will be updated by create-employee function if needed)
    INSERT INTO public.user_roles (user_id, role) 
    VALUES (NEW.id, 'technician');
    
  ELSE
    -- Regular user signup path: create organization, admin role, subscription, accounts
    
    -- إنشاء المنظمة
    INSERT INTO public.organizations (company_name, phone, email, country, city, address)
    VALUES (
      COALESCE(NEW.raw_user_meta_data->>'company_name', 'My Company'),
      NEW.raw_user_meta_data->>'phone',
      NEW.email,
      NEW.raw_user_meta_data->>'country',
      NEW.raw_user_meta_data->>'city',
      NEW.raw_user_meta_data->>'address'
    ) RETURNING id INTO new_org_id;

    -- إنشاء الملف الشخصي
    INSERT INTO public.profiles (id, organization_id, full_name, phone)
    VALUES (
      NEW.id,
      new_org_id,
      NEW.raw_user_meta_data->>'full_name',
      NEW.raw_user_meta_data->>'phone'
    );

    -- إضافة دور المسؤول
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin');
    
    -- إنشاء الاشتراك
    INSERT INTO public.subscriptions (organization_id, tier, end_date)
    VALUES (new_org_id, 'free', NOW() + INTERVAL '30 days');

    -- إنشاء شجرة الحسابات تلقائياً
    PERFORM public.initialize_default_accounts(new_org_id);
    
  END IF;

  RETURN NEW;
END;
$function$;