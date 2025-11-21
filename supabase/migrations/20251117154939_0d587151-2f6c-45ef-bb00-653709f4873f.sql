-- Create ENUM types
CREATE TYPE loyalty_card_type AS ENUM ('prepaid_package', 'stamp_reward');
CREATE TYPE loyalty_transaction_type AS ENUM ('purchase', 'service_use', 'stamp_add', 'reward_claim', 'expiry', 'refund');

-- Create loyalty_card_types table (templates)
CREATE TABLE public.loyalty_card_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  card_type loyalty_card_type NOT NULL,
  name TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  description TEXT,
  description_ar TEXT,
  
  -- For prepaid packages
  services_count INTEGER,
  package_price NUMERIC(10,2),
  
  -- For stamp rewards
  visits_required INTEGER,
  free_visits_earned INTEGER DEFAULT 1,
  
  -- Common settings
  valid_for_days INTEGER,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  CONSTRAINT valid_prepaid_config CHECK (
    card_type != 'prepaid_package' OR 
    (services_count IS NOT NULL AND services_count > 0 AND package_price IS NOT NULL AND package_price > 0)
  ),
  CONSTRAINT valid_stamp_config CHECK (
    card_type != 'stamp_reward' OR 
    (visits_required IS NOT NULL AND visits_required > 0 AND free_visits_earned IS NOT NULL AND free_visits_earned > 0)
  )
);

-- Create customer_loyalty_cards table (active cards)
CREATE TABLE public.customer_loyalty_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  card_type_id UUID NOT NULL REFERENCES public.loyalty_card_types(id) ON DELETE RESTRICT,
  
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'used_up', 'cancelled')),
  
  -- For prepaid packages
  services_remaining INTEGER DEFAULT 0,
  
  -- For stamp rewards
  current_stamps INTEGER DEFAULT 0,
  free_services_available INTEGER DEFAULT 0,
  
  -- Financial tracking
  purchase_price NUMERIC(10,2),
  purchase_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  activated_date TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  CONSTRAINT valid_card_data CHECK (
    (services_remaining >= 0) AND 
    (current_stamps >= 0) AND 
    (free_services_available >= 0)
  )
);

-- Create loyalty_card_transactions table (audit log)
CREATE TABLE public.loyalty_card_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  loyalty_card_id UUID NOT NULL REFERENCES public.customer_loyalty_cards(id) ON DELETE CASCADE,
  work_order_id UUID REFERENCES public.work_orders(id) ON DELETE SET NULL,
  
  transaction_type loyalty_transaction_type NOT NULL,
  transaction_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  services_change INTEGER DEFAULT 0,
  stamps_change INTEGER DEFAULT 0,
  free_services_change INTEGER DEFAULT 0,
  
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create organization_loyalty_settings table
CREATE TABLE public.organization_loyalty_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL UNIQUE REFERENCES public.organizations(id) ON DELETE CASCADE,
  module_enabled BOOLEAN NOT NULL DEFAULT false,
  allow_multiple_cards BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Add loyalty-related columns to work_orders
ALTER TABLE public.work_orders 
ADD COLUMN loyalty_card_id UUID REFERENCES public.customer_loyalty_cards(id) ON DELETE SET NULL,
ADD COLUMN is_loyalty_service BOOLEAN DEFAULT false,
ADD COLUMN loyalty_discount_amount NUMERIC(10,2) DEFAULT 0;

-- Add loyalty-related columns to invoices
ALTER TABLE public.invoices
ADD COLUMN loyalty_card_id UUID REFERENCES public.customer_loyalty_cards(id) ON DELETE SET NULL,
ADD COLUMN loyalty_discount_amount NUMERIC(10,2) DEFAULT 0;

-- Create indexes for performance
CREATE INDEX idx_loyalty_card_types_org ON public.loyalty_card_types(organization_id);
CREATE INDEX idx_customer_loyalty_cards_customer ON public.customer_loyalty_cards(customer_id);
CREATE INDEX idx_customer_loyalty_cards_org ON public.customer_loyalty_cards(organization_id);
CREATE INDEX idx_customer_loyalty_cards_status ON public.customer_loyalty_cards(status);
CREATE INDEX idx_loyalty_transactions_card ON public.loyalty_card_transactions(loyalty_card_id);
CREATE INDEX idx_loyalty_transactions_work_order ON public.loyalty_card_transactions(work_order_id);

-- Enable RLS
ALTER TABLE public.loyalty_card_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_loyalty_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_card_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_loyalty_settings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for loyalty_card_types
CREATE POLICY "Users can view card types in their org"
  ON public.loyalty_card_types FOR SELECT
  USING (organization_id = get_user_organization_id());

CREATE POLICY "Admins can create card types"
  ON public.loyalty_card_types FOR INSERT
  WITH CHECK (organization_id = get_user_organization_id() AND has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update card types"
  ON public.loyalty_card_types FOR UPDATE
  USING (organization_id = get_user_organization_id() AND has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete card types"
  ON public.loyalty_card_types FOR DELETE
  USING (organization_id = get_user_organization_id() AND has_role(auth.uid(), 'admin'));

-- RLS Policies for customer_loyalty_cards
CREATE POLICY "Users can view loyalty cards in their org"
  ON public.customer_loyalty_cards FOR SELECT
  USING (organization_id = get_user_organization_id());

CREATE POLICY "Users can create loyalty cards with permission"
  ON public.customer_loyalty_cards FOR INSERT
  WITH CHECK (organization_id = get_user_organization_id() AND user_can_access_feature(auth.uid(), 'loyalty_cards', 'create'));

CREATE POLICY "Users can update loyalty cards with permission"
  ON public.customer_loyalty_cards FOR UPDATE
  USING (organization_id = get_user_organization_id() AND user_can_access_feature(auth.uid(), 'loyalty_cards', 'edit'));

CREATE POLICY "Admins can delete loyalty cards"
  ON public.customer_loyalty_cards FOR DELETE
  USING (organization_id = get_user_organization_id() AND has_role(auth.uid(), 'admin'));

-- RLS Policies for loyalty_card_transactions
CREATE POLICY "Users can view transactions in their org"
  ON public.loyalty_card_transactions FOR SELECT
  USING (organization_id = get_user_organization_id());

CREATE POLICY "System can create transactions"
  ON public.loyalty_card_transactions FOR INSERT
  WITH CHECK (organization_id = get_user_organization_id());

-- RLS Policies for organization_loyalty_settings
CREATE POLICY "Users can view their org settings"
  ON public.organization_loyalty_settings FOR SELECT
  USING (organization_id = get_user_organization_id());

CREATE POLICY "Admins can manage settings"
  ON public.organization_loyalty_settings FOR ALL
  USING (organization_id = get_user_organization_id() AND has_role(auth.uid(), 'admin'));

-- Function to validate loyalty card usage
CREATE OR REPLACE FUNCTION public.validate_loyalty_card_usage(
  _card_id UUID,
  _organization_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  card_record RECORD;
  card_type_record RECORD;
  result JSONB;
BEGIN
  -- Get card details
  SELECT * INTO card_record
  FROM customer_loyalty_cards
  WHERE id = _card_id AND organization_id = _organization_id;
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false, 'error', 'Card not found');
  END IF;
  
  -- Check if card is active
  IF card_record.status != 'active' THEN
    RETURN jsonb_build_object('valid', false, 'error', 'Card is not active');
  END IF;
  
  -- Check expiry
  IF card_record.expires_at IS NOT NULL AND card_record.expires_at < NOW() THEN
    UPDATE customer_loyalty_cards SET status = 'expired' WHERE id = _card_id;
    RETURN jsonb_build_object('valid', false, 'error', 'Card has expired');
  END IF;
  
  -- Get card type
  SELECT * INTO card_type_record
  FROM loyalty_card_types
  WHERE id = card_record.card_type_id;
  
  -- Check available services/rewards
  IF card_type_record.card_type = 'prepaid_package' THEN
    IF card_record.services_remaining <= 0 THEN
      RETURN jsonb_build_object('valid', false, 'error', 'No services remaining');
    END IF;
    RETURN jsonb_build_object(
      'valid', true, 
      'card_type', 'prepaid_package',
      'services_remaining', card_record.services_remaining
    );
  ELSIF card_type_record.card_type = 'stamp_reward' THEN
    IF card_record.free_services_available > 0 THEN
      RETURN jsonb_build_object(
        'valid', true,
        'card_type', 'stamp_reward',
        'has_free_service', true,
        'current_stamps', card_record.current_stamps,
        'visits_required', card_type_record.visits_required
      );
    ELSE
      RETURN jsonb_build_object(
        'valid', true,
        'card_type', 'stamp_reward',
        'has_free_service', false,
        'current_stamps', card_record.current_stamps,
        'visits_required', card_type_record.visits_required
      );
    END IF;
  END IF;
  
  RETURN jsonb_build_object('valid', false, 'error', 'Unknown card type');
END;
$$;

-- Function to use loyalty card service
CREATE OR REPLACE FUNCTION public.use_loyalty_card_service(
  _card_id UUID,
  _work_order_id UUID,
  _use_free_service BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  card_record RECORD;
  card_type_record RECORD;
  stamps_needed INTEGER;
BEGIN
  -- Get card details
  SELECT * INTO card_record
  FROM customer_loyalty_cards
  WHERE id = _card_id;
  
  SELECT * INTO card_type_record
  FROM loyalty_card_types
  WHERE id = card_record.card_type_id;
  
  IF card_type_record.card_type = 'prepaid_package' THEN
    -- Use one service from prepaid package
    UPDATE customer_loyalty_cards
    SET services_remaining = services_remaining - 1,
        updated_at = NOW()
    WHERE id = _card_id;
    
    -- Log transaction
    INSERT INTO loyalty_card_transactions (
      organization_id, loyalty_card_id, work_order_id,
      transaction_type, services_change, created_by
    ) VALUES (
      card_record.organization_id, _card_id, _work_order_id,
      'service_use', -1, auth.uid()
    );
    
    -- Check if card is used up
    IF card_record.services_remaining - 1 <= 0 THEN
      UPDATE customer_loyalty_cards SET status = 'used_up' WHERE id = _card_id;
    END IF;
    
    RETURN jsonb_build_object('success', true, 'services_remaining', card_record.services_remaining - 1);
    
  ELSIF card_type_record.card_type = 'stamp_reward' THEN
    IF _use_free_service AND card_record.free_services_available > 0 THEN
      -- Use free service
      UPDATE customer_loyalty_cards
      SET free_services_available = free_services_available - 1,
          updated_at = NOW()
      WHERE id = _card_id;
      
      INSERT INTO loyalty_card_transactions (
        organization_id, loyalty_card_id, work_order_id,
        transaction_type, free_services_change, created_by
      ) VALUES (
        card_record.organization_id, _card_id, _work_order_id,
        'reward_claim', -1, auth.uid()
      );
      
      RETURN jsonb_build_object('success', true, 'used_free_service', true);
    ELSE
      -- Add stamp
      stamps_needed := card_type_record.visits_required;
      
      UPDATE customer_loyalty_cards
      SET current_stamps = current_stamps + 1,
          updated_at = NOW()
      WHERE id = _card_id;
      
      -- Check if earned free service
      IF (card_record.current_stamps + 1) >= stamps_needed THEN
        UPDATE customer_loyalty_cards
        SET current_stamps = 0,
            free_services_available = free_services_available + card_type_record.free_visits_earned
        WHERE id = _card_id;
        
        INSERT INTO loyalty_card_transactions (
          organization_id, loyalty_card_id, work_order_id,
          transaction_type, stamps_change, free_services_change, created_by
        ) VALUES (
          card_record.organization_id, _card_id, _work_order_id,
          'stamp_add', -(card_record.current_stamps + 1), card_type_record.free_visits_earned, auth.uid()
        );
        
        RETURN jsonb_build_object('success', true, 'earned_free_service', true, 'current_stamps', 0);
      ELSE
        INSERT INTO loyalty_card_transactions (
          organization_id, loyalty_card_id, work_order_id,
          transaction_type, stamps_change, created_by
        ) VALUES (
          card_record.organization_id, _card_id, _work_order_id,
          'stamp_add', 1, auth.uid()
        );
        
        RETURN jsonb_build_object('success', true, 'current_stamps', card_record.current_stamps + 1);
      END IF;
    END IF;
  END IF;
  
  RETURN jsonb_build_object('success', false, 'error', 'Unknown card type');
END;
$$;

-- Trigger to update updated_at
CREATE TRIGGER update_loyalty_card_types_updated_at
  BEFORE UPDATE ON public.loyalty_card_types
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_customer_loyalty_cards_updated_at
  BEFORE UPDATE ON public.customer_loyalty_cards
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_organization_loyalty_settings_updated_at
  BEFORE UPDATE ON public.organization_loyalty_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert loyalty_cards feature
INSERT INTO public.features (feature_key, feature_name, feature_name_ar, description, description_ar, category, is_active)
VALUES (
  'loyalty_cards',
  'Loyalty Cards',
  'بطاقات الولاء',
  'Manage customer loyalty programs with prepaid packages and stamp rewards',
  'إدارة برامج ولاء العملاء مع الباقات المدفوعة مسبقاً وبطاقات الطوابع',
  'operations',
  true
);

-- Add feature to free tier
INSERT INTO public.subscription_features (subscription_tier, feature_id, is_enabled)
SELECT 'free', id, true FROM public.features WHERE feature_key = 'loyalty_cards';