-- Add tax_percentage column to organizations table
ALTER TABLE public.organizations 
ADD COLUMN tax_percentage NUMERIC DEFAULT 15.0;

COMMENT ON COLUMN public.organizations.tax_percentage IS 'نسبة الضريبة المطبقة على فواتير المنظمة (%)';