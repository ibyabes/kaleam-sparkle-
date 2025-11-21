-- إنشاء جدول فئات المصروفات
CREATE TABLE IF NOT EXISTS public.expense_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  account_id UUID NOT NULL REFERENCES public.accounts(id),
  icon TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.expense_categories ENABLE ROW LEVEL SECURITY;

-- RLS Policies for expense_categories
CREATE POLICY "Users can view categories in their organization"
  ON public.expense_categories
  FOR SELECT
  USING (organization_id = public.get_user_organization_id());

CREATE POLICY "Admins can create categories"
  ON public.expense_categories
  FOR INSERT
  WITH CHECK (organization_id = public.get_user_organization_id() AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update categories"
  ON public.expense_categories
  FOR UPDATE
  USING (organization_id = public.get_user_organization_id() AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete categories"
  ON public.expense_categories
  FOR DELETE
  USING (organization_id = public.get_user_organization_id() AND public.has_role(auth.uid(), 'admin'));

-- إنشاء storage bucket للإيصالات
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'expense-receipts',
  'expense-receipts',
  false,
  10485760, -- 10MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;

-- RLS Policies for expense-receipts bucket
CREATE POLICY "Users can upload expense receipts"
  ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'expense-receipts'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can view their organization's receipts"
  ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'expense-receipts'
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
      AND organization_id::text = (storage.foldername(name))[1]
    )
  );

CREATE POLICY "Users can update their receipts"
  ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'expense-receipts'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete their receipts"
  ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'expense-receipts'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- دالة لإنشاء القيد المحاسبي التلقائي للمصروفات
CREATE OR REPLACE FUNCTION public.create_expense_accounting_entry()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _expense_account_id UUID;
  _expense_description TEXT;
  _expense_description_ar TEXT;
BEGIN
  -- فقط عند الاعتماد
  IF NEW.status = 'approved' AND (OLD.status IS NULL OR OLD.status != 'approved') THEN
    -- الحصول على حساب المصروف من الفئة
    SELECT ec.account_id INTO _expense_account_id
    FROM expense_categories ec
    WHERE ec.id = NEW.expense_category_id;
    
    IF _expense_account_id IS NULL THEN
      RAISE EXCEPTION 'Expense category account not found';
    END IF;
    
    -- إعداد الوصف
    _expense_description := 'Expense: ' || NEW.description || ' - Ref: ' || NEW.expense_number;
    _expense_description_ar := 'مصروف: ' || COALESCE(NEW.description_ar, NEW.description) || ' - مرجع: ' || NEW.expense_number;
    
    -- قيد المدين: حساب المصروف (Debit)
    INSERT INTO transactions (
      organization_id,
      transaction_date,
      transaction_type,
      reference_type,
      reference_id,
      account_id,
      debit_amount,
      credit_amount,
      description,
      description_ar,
      status,
      created_by,
      approved_by,
      approved_at
    ) VALUES (
      NEW.organization_id,
      NEW.expense_date,
      'expense',
      'expense',
      NEW.id,
      _expense_account_id,
      NEW.amount,
      0,
      _expense_description,
      _expense_description_ar,
      'approved',
      NEW.created_by,
      NEW.approved_by,
      NEW.approved_at
    );
    
    -- قيد الدائن: حساب الدفع (Credit)
    INSERT INTO transactions (
      organization_id,
      transaction_date,
      transaction_type,
      reference_type,
      reference_id,
      account_id,
      debit_amount,
      credit_amount,
      description,
      description_ar,
      status,
      created_by,
      approved_by,
      approved_at
    ) VALUES (
      NEW.organization_id,
      NEW.expense_date,
      'expense',
      'expense',
      NEW.id,
      NEW.paid_from_account_id,
      0,
      NEW.amount,
      _expense_description,
      _expense_description_ar,
      'approved',
      NEW.created_by,
      NEW.approved_by,
      NEW.approved_at
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger للقيد المحاسبي
DROP TRIGGER IF EXISTS auto_create_expense_transaction ON public.expenses;
CREATE TRIGGER auto_create_expense_transaction
  AFTER INSERT OR UPDATE ON public.expenses
  FOR EACH ROW
  EXECUTE FUNCTION public.create_expense_accounting_entry();

-- دالة لإنشاء فئات المصروفات الافتراضية
CREATE OR REPLACE FUNCTION public.initialize_expense_categories(org_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _salaries_account_id UUID;
  _utilities_account_id UUID;
  _supplies_account_id UUID;
  _maintenance_account_id UUID;
  _rent_account_id UUID;
BEGIN
  -- الحصول على IDs الحسابات
  SELECT id INTO _salaries_account_id FROM accounts WHERE organization_id = org_id AND account_code = '5100';
  SELECT id INTO _utilities_account_id FROM accounts WHERE organization_id = org_id AND account_code = '5200';
  SELECT id INTO _supplies_account_id FROM accounts WHERE organization_id = org_id AND account_code = '5300';
  SELECT id INTO _maintenance_account_id FROM accounts WHERE organization_id = org_id AND account_code = '5400';
  SELECT id INTO _rent_account_id FROM accounts WHERE organization_id = org_id AND account_code = '5500';
  
  -- إنشاء الفئات الافتراضية
  INSERT INTO expense_categories (organization_id, name, name_ar, account_id, icon)
  VALUES
    (org_id, 'Salaries', 'رواتب', _salaries_account_id, 'Users'),
    (org_id, 'Utilities', 'كهرباء وماء', _utilities_account_id, 'Zap'),
    (org_id, 'Supplies', 'مواد تنظيف', _supplies_account_id, 'Package'),
    (org_id, 'Maintenance', 'صيانة', _maintenance_account_id, 'Wrench'),
    (org_id, 'Rent', 'إيجار', _rent_account_id, 'Home')
  ON CONFLICT DO NOTHING;
END;
$$;

-- Trigger to update updated_at
DROP TRIGGER IF EXISTS update_expense_categories_updated_at ON public.expense_categories;
CREATE TRIGGER update_expense_categories_updated_at
  BEFORE UPDATE ON public.expense_categories
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();