-- Create notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  title_ar TEXT,
  message TEXT NOT NULL,
  message_ar TEXT,
  type TEXT NOT NULL DEFAULT 'info',
  reference_type TEXT,
  reference_id UUID,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  read_at TIMESTAMP WITH TIME ZONE
);

-- Create expense_approvers table (defines who approves at each level)
CREATE TABLE IF NOT EXISTS public.expense_approvers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  approval_level INTEGER NOT NULL,
  min_amount NUMERIC NOT NULL DEFAULT 0,
  max_amount NUMERIC,
  approver_user_id UUID NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create expense_approvals table (tracks actual approvals)
CREATE TABLE IF NOT EXISTS public.expense_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_id UUID NOT NULL REFERENCES public.expenses(id) ON DELETE CASCADE,
  approval_level INTEGER NOT NULL,
  approver_user_id UUID NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, approved, rejected
  comments TEXT,
  approved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(expense_id, approval_level, approver_user_id)
);

-- Enable RLS
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_approvers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_approvals ENABLE ROW LEVEL SECURITY;

-- RLS Policies for notifications
CREATE POLICY "Users can view their own notifications"
ON public.notifications FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Users can update their own notifications"
ON public.notifications FOR UPDATE
USING (user_id = auth.uid());

CREATE POLICY "System can create notifications"
ON public.notifications FOR INSERT
WITH CHECK (organization_id = get_user_organization_id());

-- RLS Policies for expense_approvers
CREATE POLICY "Admins can manage approvers"
ON public.expense_approvers FOR ALL
USING (organization_id = get_user_organization_id() AND has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view approvers in their org"
ON public.expense_approvers FOR SELECT
USING (organization_id = get_user_organization_id());

-- RLS Policies for expense_approvals
CREATE POLICY "Users can view approvals in their org"
ON public.expense_approvals FOR SELECT
USING (EXISTS (
  SELECT 1 FROM public.expenses e 
  WHERE e.id = expense_approvals.expense_id 
  AND e.organization_id = get_user_organization_id()
));

CREATE POLICY "Approvers can approve/reject"
ON public.expense_approvals FOR UPDATE
USING (approver_user_id = auth.uid());

CREATE POLICY "System can create approval records"
ON public.expense_approvals FOR INSERT
WITH CHECK (EXISTS (
  SELECT 1 FROM public.expenses e 
  WHERE e.id = expense_approvals.expense_id 
  AND e.organization_id = get_user_organization_id()
));

-- Function to create approval workflow when expense is submitted
CREATE OR REPLACE FUNCTION public.create_expense_approval_workflow()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  approver RECORD;
  notification_title TEXT;
  notification_message TEXT;
BEGIN
  -- Only create workflow when status changes to pending_approval
  IF NEW.status = 'pending_approval' AND (OLD.status IS NULL OR OLD.status != 'pending_approval') THEN
    
    -- Find all approvers for this expense amount
    FOR approver IN 
      SELECT DISTINCT ON (approval_level) 
        approval_level, approver_user_id
      FROM public.expense_approvers
      WHERE organization_id = NEW.organization_id
        AND is_active = true
        AND NEW.amount >= min_amount
        AND (max_amount IS NULL OR NEW.amount <= max_amount)
      ORDER BY approval_level, created_at
    LOOP
      -- Create approval record
      INSERT INTO public.expense_approvals (
        expense_id,
        approval_level,
        approver_user_id,
        status
      ) VALUES (
        NEW.id,
        approver.approval_level,
        approver.approver_user_id,
        'pending'
      );
      
      -- Create notification for approver (only for first level initially)
      IF approver.approval_level = 1 THEN
        notification_title := 'New Expense Approval Request';
        notification_message := 'Expense ' || NEW.expense_number || ' requires your approval. Amount: ' || NEW.amount;
        
        INSERT INTO public.notifications (
          organization_id,
          user_id,
          title,
          title_ar,
          message,
          message_ar,
          type,
          reference_type,
          reference_id
        ) VALUES (
          NEW.organization_id,
          approver.approver_user_id,
          notification_title,
          'طلب موافقة مصروف جديد',
          notification_message,
          'المصروف رقم ' || NEW.expense_number || ' يتطلب موافقتك. المبلغ: ' || NEW.amount,
          'approval_request',
          'expense',
          NEW.id
        );
      END IF;
    END LOOP;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Function to handle approval/rejection
CREATE OR REPLACE FUNCTION public.handle_expense_approval()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  expense_rec RECORD;
  next_level INTEGER;
  next_approver RECORD;
  all_current_level_approved BOOLEAN;
  notification_title TEXT;
  notification_message TEXT;
BEGIN
  -- Only process when status changes to approved or rejected
  IF NEW.status = OLD.status THEN
    RETURN NEW;
  END IF;
  
  -- Get expense details
  SELECT * INTO expense_rec FROM public.expenses WHERE id = NEW.expense_id;
  
  IF NEW.status = 'rejected' THEN
    -- Update expense status to rejected
    UPDATE public.expenses 
    SET status = 'rejected'
    WHERE id = NEW.expense_id;
    
    -- Notify expense creator
    INSERT INTO public.notifications (
      organization_id,
      user_id,
      title,
      title_ar,
      message,
      message_ar,
      type,
      reference_type,
      reference_id
    ) VALUES (
      expense_rec.organization_id,
      expense_rec.created_by,
      'Expense Rejected',
      'تم رفض المصروف',
      'Your expense ' || expense_rec.expense_number || ' has been rejected. ' || COALESCE(NEW.comments, ''),
      'تم رفض المصروف رقم ' || expense_rec.expense_number || '. ' || COALESCE(NEW.comments, ''),
      'expense_rejected',
      'expense',
      NEW.expense_id
    );
    
  ELSIF NEW.status = 'approved' THEN
    -- Check if all approvals at current level are approved
    SELECT NOT EXISTS (
      SELECT 1 FROM public.expense_approvals
      WHERE expense_id = NEW.expense_id
        AND approval_level = NEW.approval_level
        AND status != 'approved'
    ) INTO all_current_level_approved;
    
    IF all_current_level_approved THEN
      -- Check if there's a next level
      SELECT MIN(approval_level) INTO next_level
      FROM public.expense_approvals
      WHERE expense_id = NEW.expense_id
        AND approval_level > NEW.approval_level
        AND status = 'pending';
      
      IF next_level IS NOT NULL THEN
        -- Notify next level approvers
        FOR next_approver IN 
          SELECT approver_user_id 
          FROM public.expense_approvals
          WHERE expense_id = NEW.expense_id
            AND approval_level = next_level
        LOOP
          INSERT INTO public.notifications (
            organization_id,
            user_id,
            title,
            title_ar,
            message,
            message_ar,
            type,
            reference_type,
            reference_id
          ) VALUES (
            expense_rec.organization_id,
            next_approver.approver_user_id,
            'Expense Approval Required',
            'مطلوب موافقة على مصروف',
            'Expense ' || expense_rec.expense_number || ' requires your approval. Amount: ' || expense_rec.amount,
            'المصروف رقم ' || expense_rec.expense_number || ' يتطلب موافقتك. المبلغ: ' || expense_rec.amount,
            'approval_request',
            'expense',
            NEW.expense_id
          );
        END LOOP;
      ELSE
        -- All approvals complete - approve expense
        UPDATE public.expenses 
        SET 
          status = 'approved',
          approved_by = NEW.approver_user_id,
          approved_at = now()
        WHERE id = NEW.expense_id;
        
        -- Notify expense creator
        INSERT INTO public.notifications (
          organization_id,
          user_id,
          title,
          title_ar,
          message,
          message_ar,
          type,
          reference_type,
          reference_id
        ) VALUES (
          expense_rec.organization_id,
          expense_rec.created_by,
          'Expense Approved',
          'تم الموافقة على المصروف',
          'Your expense ' || expense_rec.expense_number || ' has been fully approved.',
          'تم الموافقة على المصروف رقم ' || expense_rec.expense_number || ' بالكامل.',
          'expense_approved',
          'expense',
          NEW.expense_id
        );
      END IF;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create triggers
DROP TRIGGER IF EXISTS create_expense_approval_workflow_trigger ON public.expenses;
CREATE TRIGGER create_expense_approval_workflow_trigger
  AFTER INSERT OR UPDATE ON public.expenses
  FOR EACH ROW
  EXECUTE FUNCTION public.create_expense_approval_workflow();

DROP TRIGGER IF EXISTS handle_expense_approval_trigger ON public.expense_approvals;
CREATE TRIGGER handle_expense_approval_trigger
  AFTER UPDATE ON public.expense_approvals
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_expense_approval();

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_expense_approvers_org ON public.expense_approvers(organization_id, is_active);
CREATE INDEX IF NOT EXISTS idx_expense_approvals_expense ON public.expense_approvals(expense_id, approval_level);
CREATE INDEX IF NOT EXISTS idx_expense_approvals_approver ON public.expense_approvals(approver_user_id, status);