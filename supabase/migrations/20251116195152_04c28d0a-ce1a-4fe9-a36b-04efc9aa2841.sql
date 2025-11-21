-- Ensure only one trigger handles expense accounting entries
DROP TRIGGER IF EXISTS auto_create_expense_transaction ON public.expenses;

-- Clean duplicates only for expense references to allow creating partial unique index
WITH d AS (
  SELECT id,
         ROW_NUMBER() OVER (
           PARTITION BY reference_id, account_id 
           ORDER BY created_at DESC
         ) rn
  FROM public.transactions
  WHERE reference_type = 'expense'
)
DELETE FROM public.transactions
WHERE id IN (SELECT id FROM d WHERE rn > 1);

-- Create partial unique index for expenses only
CREATE UNIQUE INDEX IF NOT EXISTS uniq_expense_ref_account_idx
ON public.transactions(reference_id, account_id)
WHERE reference_type = 'expense';

-- Update function to use ON CONFLICT ON CONSTRAINT for the partial unique index
CREATE OR REPLACE FUNCTION public.create_expense_accounting_entry()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_desc_en text;
  v_desc_ar text;
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.transactions
    WHERE reference_type = 'expense' AND reference_id = OLD.id;
    RETURN OLD;
  END IF;

  v_desc_en := 'Expense: ' || NEW.description || ' - Ref: ' || NEW.expense_number;
  v_desc_ar := 'مصروف: ' || COALESCE(NEW.description_ar, NEW.description) || ' - مرجع: ' || NEW.expense_number;

  IF NEW.status <> 'approved' THEN
    IF TG_OP = 'UPDATE' AND COALESCE(OLD.status, 'draft') = 'approved' THEN
      DELETE FROM public.transactions
      WHERE reference_type = 'expense' AND reference_id = NEW.id;
    END IF;
    RETURN NEW;
  END IF;

  -- Debit entry (expense account)
  INSERT INTO public.transactions (
    organization_id, transaction_date, transaction_type,
    reference_type, reference_id, account_id,
    debit_amount, credit_amount,
    description, description_ar, status,
    created_by, approved_by, approved_at
  ) VALUES (
    NEW.organization_id, NEW.expense_date, 'expense',
    'expense', NEW.id, NEW.expense_category_id,
    NEW.amount, 0,
    v_desc_en, v_desc_ar, 'approved',
    NEW.created_by, NEW.approved_by, NEW.approved_at
  )
  ON CONFLICT ON CONSTRAINT uniq_expense_ref_account_idx
  DO UPDATE SET
    organization_id = EXCLUDED.organization_id,
    transaction_date = EXCLUDED.transaction_date,
    debit_amount = EXCLUDED.debit_amount,
    credit_amount = EXCLUDED.credit_amount,
    description = EXCLUDED.description,
    description_ar = EXCLUDED.description_ar,
    status = EXCLUDED.status,
    approved_by = EXCLUDED.approved_by,
    approved_at = EXCLUDED.approved_at,
    updated_at = NOW();

  -- Credit entry (paid from account)
  INSERT INTO public.transactions (
    organization_id, transaction_date, transaction_type,
    reference_type, reference_id, account_id,
    debit_amount, credit_amount,
    description, description_ar, status,
    created_by, approved_by, approved_at
  ) VALUES (
    NEW.organization_id, NEW.expense_date, 'expense',
    'expense', NEW.id, NEW.paid_from_account_id,
    0, NEW.amount,
    v_desc_en, v_desc_ar, 'approved',
    NEW.created_by, NEW.approved_by, NEW.approved_at
  )
  ON CONFLICT ON CONSTRAINT uniq_expense_ref_account_idx
  DO UPDATE SET
    organization_id = EXCLUDED.organization_id,
    transaction_date = EXCLUDED.transaction_date,
    debit_amount = EXCLUDED.debit_amount,
    credit_amount = EXCLUDED.credit_amount,
    description = EXCLUDED.description,
    description_ar = EXCLUDED.description_ar,
    status = EXCLUDED.status,
    approved_by = EXCLUDED.approved_by,
    approved_at = EXCLUDED.approved_at,
    updated_at = NOW();

  RETURN NEW;
END;
$$;