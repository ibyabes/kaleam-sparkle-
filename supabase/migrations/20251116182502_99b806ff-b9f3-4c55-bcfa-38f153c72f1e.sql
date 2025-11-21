-- Drop existing trigger if exists
DROP TRIGGER IF EXISTS create_expense_accounting_entry_trigger ON expenses;

-- Recreate the function to work with accounts directly
CREATE OR REPLACE FUNCTION public.create_expense_accounting_entry()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _expense_description TEXT;
  _expense_description_ar TEXT;
BEGIN
  -- فقط عند الاعتماد
  IF NEW.status = 'approved' AND (OLD.status IS NULL OR OLD.status != 'approved') THEN
    -- إعداد الوصف
    _expense_description := 'Expense: ' || NEW.description || ' - Ref: ' || NEW.expense_number;
    _expense_description_ar := 'مصروف: ' || COALESCE(NEW.description_ar, NEW.description) || ' - مرجع: ' || NEW.expense_number;
    
    -- قيد المدين: حساب المصروف (Debit) - expense_category_id هو الآن account_id مباشرة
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
      NEW.expense_category_id, -- استخدام expense_category_id مباشرة كـ account_id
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
$function$;

-- Create the trigger
CREATE TRIGGER create_expense_accounting_entry_trigger
AFTER INSERT OR UPDATE ON expenses
FOR EACH ROW
EXECUTE FUNCTION create_expense_accounting_entry();