-- Update default status from 'pending' to 'waiting'
ALTER TABLE work_orders 
ALTER COLUMN status SET DEFAULT 'waiting';

-- Update existing orders with 'pending' status to 'waiting'
UPDATE work_orders 
SET status = 'waiting' 
WHERE status = 'pending';