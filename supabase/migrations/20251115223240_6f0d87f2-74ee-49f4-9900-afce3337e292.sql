-- إنشاء جدول work_order_services لربط عدة خدمات بأمر عمل واحد
CREATE TABLE IF NOT EXISTS public.work_order_services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  work_order_id UUID NOT NULL REFERENCES public.work_orders(id) ON DELETE CASCADE,
  service_id UUID NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
  price NUMERIC NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE
);

-- تفعيل RLS على الجدول الجديد
ALTER TABLE public.work_order_services ENABLE ROW LEVEL SECURITY;

-- إضافة RLS policies
CREATE POLICY org_select ON public.work_order_services
  FOR SELECT USING (organization_id = get_user_organization_id());

CREATE POLICY org_insert ON public.work_order_services
  FOR INSERT WITH CHECK (organization_id = get_user_organization_id());

CREATE POLICY org_delete ON public.work_order_services
  FOR DELETE USING (organization_id = get_user_organization_id());

-- إضافة عمود work_order_number لجدول work_orders
ALTER TABLE public.work_orders ADD COLUMN IF NOT EXISTS work_order_number TEXT UNIQUE;

-- إنشاء index على work_order_number للأداء
CREATE INDEX IF NOT EXISTS idx_work_orders_number ON public.work_orders(work_order_number);

-- Function لتوليد رقم أمر العمل التسلسلي
CREATE OR REPLACE FUNCTION public.generate_work_order_number(org_id UUID)
RETURNS TEXT AS $$
DECLARE
  current_year TEXT;
  current_month TEXT;
  sequence_num INT;
  new_number TEXT;
BEGIN
  current_year := TO_CHAR(NOW(), 'YY');
  current_month := TO_CHAR(NOW(), 'MM');
  
  -- الحصول على آخر رقم تسلسلي لهذا الشهر والمنظمة
  SELECT COALESCE(MAX(
    CAST(SPLIT_PART(work_order_number, '-', 4) AS INT)
  ), 0) + 1
  INTO sequence_num
  FROM public.work_orders
  WHERE organization_id = org_id
    AND work_order_number LIKE 'W-' || current_year || '-' || current_month || '-%';
  
  new_number := 'W-' || current_year || '-' || current_month || '-' || 
                LPAD(sequence_num::TEXT, 5, '0');
  
  RETURN new_number;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Function للـ trigger
CREATE OR REPLACE FUNCTION public.set_work_order_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.work_order_number IS NULL THEN
    NEW.work_order_number := public.generate_work_order_number(NEW.organization_id);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- إنشاء Trigger لتوليد الرقم تلقائياً عند الإنشاء
DROP TRIGGER IF EXISTS trigger_set_work_order_number ON public.work_orders;
CREATE TRIGGER trigger_set_work_order_number
  BEFORE INSERT ON public.work_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_work_order_number();

-- تحديث أوامر العمل الموجودة لإضافة أرقام تسلسلية
DO $$
DECLARE
  wo_record RECORD;
BEGIN
  FOR wo_record IN 
    SELECT id, organization_id, created_at 
    FROM public.work_orders 
    WHERE work_order_number IS NULL
    ORDER BY created_at
  LOOP
    UPDATE public.work_orders
    SET work_order_number = public.generate_work_order_number(wo_record.organization_id)
    WHERE id = wo_record.id;
  END LOOP;
END $$;