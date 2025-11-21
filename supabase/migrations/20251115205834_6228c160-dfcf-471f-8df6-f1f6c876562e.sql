-- Create work_order_history table to track changes
CREATE TABLE IF NOT EXISTS public.work_order_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  work_order_id UUID NOT NULL REFERENCES public.work_orders(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  field_changed TEXT NOT NULL,
  old_value TEXT,
  new_value TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.work_order_history ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "org_select" ON public.work_order_history
  FOR SELECT
  USING (organization_id = get_user_organization_id());

CREATE POLICY "org_insert" ON public.work_order_history
  FOR INSERT
  WITH CHECK (organization_id = get_user_organization_id());

-- Create index for better performance
CREATE INDEX idx_work_order_history_work_order_id ON public.work_order_history(work_order_id);
CREATE INDEX idx_work_order_history_created_at ON public.work_order_history(created_at DESC);