-- Add name_ar and description_ar fields to services table
ALTER TABLE public.services 
ADD COLUMN IF NOT EXISTS name_ar TEXT,
ADD COLUMN IF NOT EXISTS description_ar TEXT;

-- Add name_ar field to service_groups table
ALTER TABLE public.service_groups 
ADD COLUMN IF NOT EXISTS name_ar TEXT;