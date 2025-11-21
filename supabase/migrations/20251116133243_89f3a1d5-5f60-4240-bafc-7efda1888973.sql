-- Add queue_number and queue_date columns to work_orders table
ALTER TABLE work_orders 
ADD COLUMN IF NOT EXISTS queue_number INTEGER,
ADD COLUMN IF NOT EXISTS queue_date DATE,
ADD COLUMN IF NOT EXISTS started_at TIMESTAMP WITH TIME ZONE;

-- Create function to generate daily queue number
CREATE OR REPLACE FUNCTION generate_daily_queue_number(org_id uuid)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  next_number INTEGER;
  today_date DATE := CURRENT_DATE;
BEGIN
  -- Get the last queue number for today and this organization
  SELECT COALESCE(MAX(queue_number), 0) + 1
  INTO next_number
  FROM work_orders
  WHERE organization_id = org_id
    AND queue_date = today_date;
  
  RETURN next_number;
END;
$$;

-- Create trigger function to set queue number automatically
CREATE OR REPLACE FUNCTION set_queue_number()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.queue_number IS NULL THEN
    NEW.queue_number := generate_daily_queue_number(NEW.organization_id);
    NEW.queue_date := CURRENT_DATE;
  END IF;
  RETURN NEW;
END;
$$;

-- Drop trigger if exists and create new one
DROP TRIGGER IF EXISTS trigger_set_queue_number ON work_orders;
CREATE TRIGGER trigger_set_queue_number
BEFORE INSERT ON work_orders
FOR EACH ROW
EXECUTE FUNCTION set_queue_number();

-- Update started_at when status changes to in_progress
CREATE OR REPLACE FUNCTION set_started_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Set started_at when status changes to in_progress for the first time
  IF NEW.status = 'in_progress' AND (OLD.status IS NULL OR OLD.status != 'in_progress') THEN
    IF NEW.started_at IS NULL THEN
      NEW.started_at := NOW();
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_set_started_at ON work_orders;
CREATE TRIGGER trigger_set_started_at
BEFORE UPDATE ON work_orders
FOR EACH ROW
EXECUTE FUNCTION set_started_at();