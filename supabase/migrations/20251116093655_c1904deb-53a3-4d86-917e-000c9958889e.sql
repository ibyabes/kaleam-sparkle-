-- المرحلة 1: إضافة حقول الحسابات الافتراضية لطرق الدفع في جدول organizations
ALTER TABLE organizations
ADD COLUMN IF NOT EXISTS default_cash_account_id UUID REFERENCES accounts(id),
ADD COLUMN IF NOT EXISTS default_card_account_id UUID REFERENCES accounts(id),
ADD COLUMN IF NOT EXISTS default_bank_account_id UUID REFERENCES accounts(id);

-- إنشاء view لحساب حالة دفع الفواتير
CREATE OR REPLACE VIEW invoice_payment_status AS
SELECT 
  i.id,
  i.invoice_number,
  i.total_amount,
  COALESCE(SUM(p.amount), 0) as paid_amount,
  i.total_amount - COALESCE(SUM(p.amount), 0) as remaining_amount,
  CASE 
    WHEN COALESCE(SUM(p.amount), 0) = 0 THEN 'pending'
    WHEN COALESCE(SUM(p.amount), 0) >= i.total_amount THEN 'paid'
    ELSE 'partial'
  END as payment_status
FROM invoices i
LEFT JOIN payments p ON i.id = p.invoice_id
GROUP BY i.id, i.invoice_number, i.total_amount;

-- تحديث function لإنشاء المعاملات المحاسبية عند الدفع
CREATE OR REPLACE FUNCTION auto_create_payment_transaction()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _ar_account_id UUID;
  _invoice_number TEXT;
BEGIN
  -- التحقق من وجود حساب الدفع
  IF NEW.payment_account_id IS NULL THEN
    RETURN NEW;
  END IF;
  
  -- الحصول على رقم الفاتورة
  SELECT invoice_number INTO _invoice_number
  FROM invoices
  WHERE id = NEW.invoice_id;
  
  -- الحصول على حساب الذمم المدينة (Accounts Receivable)
  SELECT id INTO _ar_account_id
  FROM accounts
  WHERE organization_id = NEW.organization_id
    AND account_code = '1300'
    AND is_system_account = true
  LIMIT 1;
  
  IF _ar_account_id IS NULL THEN
    RAISE EXCEPTION 'Accounts Receivable account not found';
  END IF;
  
  -- قيد المدين: حساب الدفع (نقد/بطاقة/بنك) - Debit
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
    status
  ) VALUES (
    NEW.organization_id,
    COALESCE(NEW.payment_date::date, CURRENT_DATE),
    'invoice_payment',
    'payment',
    NEW.id,
    NEW.payment_account_id,
    NEW.amount,
    0,
    'Payment received for invoice #' || _invoice_number,
    'دفعة مستلمة للفاتورة رقم ' || _invoice_number,
    'approved'
  );
  
  -- قيد الدائن: حساب الذمم المدينة - Credit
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
    status
  ) VALUES (
    NEW.organization_id,
    COALESCE(NEW.payment_date::date, CURRENT_DATE),
    'invoice_payment',
    'payment',
    NEW.id,
    _ar_account_id,
    0,
    NEW.amount,
    'Payment received for invoice #' || _invoice_number,
    'دفعة مستلمة للفاتورة رقم ' || _invoice_number,
    'approved'
  );
  
  RETURN NEW;
END;
$$;

-- حذف trigger القديم إن وجد وإنشاء trigger جديد
DROP TRIGGER IF EXISTS on_payment_insert ON payments;
CREATE TRIGGER on_payment_insert
  AFTER INSERT ON payments
  FOR EACH ROW
  EXECUTE FUNCTION auto_create_payment_transaction();

-- function لتحديث حالة الفاتورة بناءً على المدفوعات
CREATE OR REPLACE FUNCTION update_invoice_status_on_payment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _total_paid NUMERIC;
  _invoice_total NUMERIC;
  _new_status TEXT;
BEGIN
  -- حساب إجمالي المدفوع
  SELECT COALESCE(SUM(amount), 0) INTO _total_paid
  FROM payments
  WHERE invoice_id = NEW.invoice_id;
  
  -- الحصول على إجمالي الفاتورة
  SELECT total_amount INTO _invoice_total
  FROM invoices
  WHERE id = NEW.invoice_id;
  
  -- تحديد الحالة
  IF _total_paid = 0 THEN
    _new_status := 'pending';
  ELSIF _total_paid >= _invoice_total THEN
    _new_status := 'paid';
  ELSE
    _new_status := 'partial';
  END IF;
  
  -- تحديث حالة الفاتورة
  UPDATE invoices
  SET status = _new_status
  WHERE id = NEW.invoice_id;
  
  RETURN NEW;
END;
$$;

-- trigger لتحديث حالة الفاتورة تلقائياً
DROP TRIGGER IF EXISTS on_payment_status_update ON payments;
CREATE TRIGGER on_payment_status_update
  AFTER INSERT ON payments
  FOR EACH ROW
  EXECUTE FUNCTION update_invoice_status_on_payment();