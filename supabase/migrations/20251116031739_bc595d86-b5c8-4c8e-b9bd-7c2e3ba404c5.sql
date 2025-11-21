-- ==========================================
-- المرحلة 1: إنشاء Function لحساب التأثير على الرصيد
-- ==========================================

create or replace function public.calculate_balance_impact(
  _account_type account_type,
  _debit_amount numeric,
  _credit_amount numeric
)
returns numeric
language plpgsql
immutable
as $$
begin
  -- القواعد المحاسبية:
  -- الأصول (Assets) & المصاريف (Expenses):
  --   Debit يزيد الرصيد (+)
  --   Credit ينقص الرصيد (-)
  
  -- الخصوم (Liabilities) & حقوق الملكية (Equity) & الإيرادات (Revenue):
  --   Credit يزيد الرصيد (+)
  --   Debit ينقص الرصيد (-)
  
  if _account_type in ('asset', 'expense') then
    return _debit_amount - _credit_amount;
  else
    return _credit_amount - _debit_amount;
  end if;
end;
$$;

-- ==========================================
-- المرحلة 2: إنشاء Trigger Function الرئيسية
-- ==========================================

create or replace function public.update_account_balance_on_transaction()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  _account_type account_type;
  _old_impact numeric := 0;
  _new_impact numeric := 0;
begin
  -- حالة DELETE: إلغاء التأثير القديم
  if TG_OP = 'DELETE' then
    if OLD.status = 'approved' then
      select account_type into _account_type
      from accounts where id = OLD.account_id;
      
      _old_impact := calculate_balance_impact(
        _account_type,
        OLD.debit_amount,
        OLD.credit_amount
      );
      
      update accounts 
      set current_balance = current_balance - _old_impact
      where id = OLD.account_id;
    end if;
    
    return OLD;
  end if;
  
  -- حالة INSERT: إضافة التأثير الجديد
  if TG_OP = 'INSERT' then
    -- تحديث فقط إذا كانت المعاملة معتمدة
    if NEW.status = 'approved' then
      select account_type into _account_type
      from accounts where id = NEW.account_id;
      
      _new_impact := calculate_balance_impact(
        _account_type,
        NEW.debit_amount,
        NEW.credit_amount
      );
      
      update accounts 
      set current_balance = current_balance + _new_impact
      where id = NEW.account_id;
    end if;
    
    return NEW;
  end if;
  
  -- حالة UPDATE: إزالة التأثير القديم وإضافة الجديد
  if TG_OP = 'UPDATE' then
    -- إذا تغير الحساب أو المبالغ أو الحالة
    if OLD.account_id != NEW.account_id 
       or OLD.debit_amount != NEW.debit_amount
       or OLD.credit_amount != NEW.credit_amount
       or OLD.status != NEW.status then
      
      -- إلغاء التأثير القديم (إذا كان معتمد)
      if OLD.status = 'approved' then
        select account_type into _account_type
        from accounts where id = OLD.account_id;
        
        _old_impact := calculate_balance_impact(
          _account_type,
          OLD.debit_amount,
          OLD.credit_amount
        );
        
        update accounts 
        set current_balance = current_balance - _old_impact
        where id = OLD.account_id;
      end if;
      
      -- إضافة التأثير الجديد (إذا أصبح معتمد)
      if NEW.status = 'approved' then
        select account_type into _account_type
        from accounts where id = NEW.account_id;
        
        _new_impact := calculate_balance_impact(
          _account_type,
          NEW.debit_amount,
          NEW.credit_amount
        );
        
        update accounts 
        set current_balance = current_balance + _new_impact
        where id = NEW.account_id;
      end if;
    end if;
    
    return NEW;
  end if;
  
  return NEW;
end;
$$;

-- ==========================================
-- المرحلة 3: إنشاء Trigger على جدول transactions
-- ==========================================

drop trigger if exists update_account_balance_trigger on public.transactions;

create trigger update_account_balance_trigger
after insert or update or delete on public.transactions
for each row
execute function public.update_account_balance_on_transaction();

-- ==========================================
-- المرحلة 4: تحديث دالة auto_create_payment_transaction
-- ==========================================

create or replace function public.auto_create_payment_transaction()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  _ar_account_id uuid;
  _payment_account_id uuid;
begin
  -- Only create transactions if payment_account_id is set
  if new.payment_account_id is null then
    return new;
  end if;
  
  -- Find Accounts Receivable account
  select id into _ar_account_id
  from accounts
  where organization_id = new.organization_id
    and account_code = '1300'
    and is_system_account = true
  limit 1;
  
  if _ar_account_id is null then
    raise exception 'Accounts Receivable account not found';
  end if;
  
  -- Debit: Cash/Bank account
  insert into transactions (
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
    created_by,
    status
  ) values (
    new.organization_id,
    new.payment_date::date,
    'invoice_payment',
    'payment',
    new.id,
    new.payment_account_id,
    new.amount,
    0,
    'Payment received for invoice #' || (select invoice_number from invoices where id = new.invoice_id),
    'دفعة مستلمة للفاتورة رقم ' || (select invoice_number from invoices where id = new.invoice_id),
    new.organization_id,
    'approved'
  );
  
  -- Credit: Accounts Receivable
  insert into transactions (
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
    created_by,
    status
  ) values (
    new.organization_id,
    new.payment_date::date,
    'invoice_payment',
    'payment',
    new.id,
    _ar_account_id,
    0,
    new.amount,
    'Payment received for invoice #' || (select invoice_number from invoices where id = new.invoice_id),
    'دفعة مستلمة للفاتورة رقم ' || (select invoice_number from invoices where id = new.invoice_id),
    new.organization_id,
    'approved'
  );
  
  -- الـ trigger الجديد سيتولى تحديث الأرصدة تلقائياً
  -- لا حاجة للتحديث اليدوي
  
  return new;
end;
$$;

-- ==========================================
-- المرحلة 5: إنشاء Function لإعادة حساب جميع الأرصدة
-- ==========================================

create or replace function public.recalculate_all_account_balances(org_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  _account record;
  _total_impact numeric;
begin
  -- لكل حساب في المنظمة
  for _account in 
    select id, account_type, opening_balance 
    from accounts 
    where organization_id = org_id
  loop
    -- حساب مجموع التأثيرات من جميع المعاملات المعتمدة
    select coalesce(sum(
      calculate_balance_impact(
        _account.account_type,
        debit_amount,
        credit_amount
      )
    ), 0) into _total_impact
    from transactions
    where account_id = _account.id
      and status = 'approved';
    
    -- تحديث الرصيد = الرصيد الافتتاحي + مجموع التأثيرات
    update accounts
    set current_balance = _account.opening_balance + _total_impact
    where id = _account.id;
  end loop;
end;
$$;

-- ==========================================
-- المرحلة 6: إعادة حساب جميع الأرصدة للمنظمات الموجودة
-- ==========================================

do $$
declare
  org record;
begin
  for org in select id from organizations loop
    perform recalculate_all_account_balances(org.id);
  end loop;
end;
$$;