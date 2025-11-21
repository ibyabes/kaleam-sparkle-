-- Create storage bucket for company logos
INSERT INTO storage.buckets (id, name, public)
VALUES ('company-logos', 'company-logos', true);

-- Create RLS policies for company logos
CREATE POLICY "Users can view their organization's logo"
ON storage.objects FOR SELECT
USING (bucket_id = 'company-logos' AND (storage.foldername(name))[1] = get_user_organization_id()::text);

CREATE POLICY "Users can upload their organization's logo"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'company-logos' AND (storage.foldername(name))[1] = get_user_organization_id()::text);

CREATE POLICY "Users can update their organization's logo"
ON storage.objects FOR UPDATE
USING (bucket_id = 'company-logos' AND (storage.foldername(name))[1] = get_user_organization_id()::text);

CREATE POLICY "Users can delete their organization's logo"
ON storage.objects FOR DELETE
USING (bucket_id = 'company-logos' AND (storage.foldername(name))[1] = get_user_organization_id()::text);