-- إزالة الـ UNIQUE constraint القديم
ALTER TABLE public.work_orders DROP CONSTRAINT IF EXISTS work_orders_work_order_number_key;

-- إضافة UNIQUE constraint مركب على (organization_id, work_order_number)
ALTER TABLE public.work_orders 
  ADD CONSTRAINT work_orders_org_number_unique 
  UNIQUE (organization_id, work_order_number);

-- تحديث الـ index ليكون مركباً أيضاً
DROP INDEX IF EXISTS idx_work_orders_number;
CREATE INDEX idx_work_orders_org_number ON public.work_orders(organization_id, work_order_number);