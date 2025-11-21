-- Fix security issues

-- Add RLS policies for user_roles
CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Admins can manage roles"
  ON public.user_roles FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- Add RLS policies for package_services
CREATE POLICY "org_select" ON public.package_services FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.service_packages sp
    WHERE sp.id = package_services.package_id
    AND sp.organization_id = public.get_user_organization_id()
  ));

CREATE POLICY "org_insert" ON public.package_services FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.service_packages sp
    WHERE sp.id = package_services.package_id
    AND sp.organization_id = public.get_user_organization_id()
  ));

CREATE POLICY "org_delete" ON public.package_services FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM public.service_packages sp
    WHERE sp.id = package_services.package_id
    AND sp.organization_id = public.get_user_organization_id()
  ));