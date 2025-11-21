-- Add item_type column to invoice_items table
-- This field distinguishes between 'service' and 'inventory' items
ALTER TABLE public.invoice_items
ADD COLUMN IF NOT EXISTS item_type VARCHAR(20) DEFAULT 'service' CHECK (item_type IN ('service', 'inventory'));

-- Add inventory_item_id column for inventory items
ALTER TABLE public.invoice_items
ADD COLUMN IF NOT EXISTS inventory_item_id UUID REFERENCES public.inventory_items(id) ON DELETE SET NULL;

-- Add quantity column for inventory items
ALTER TABLE public.invoice_items
ADD COLUMN IF NOT EXISTS quantity NUMERIC(10, 2) DEFAULT 1;

-- Add cost_price column to track inventory cost at time of sale
ALTER TABLE public.invoice_items
ADD COLUMN IF NOT EXISTS cost_price NUMERIC(10, 2) DEFAULT 0;

-- Update existing records to be 'service' type
UPDATE public.invoice_items
SET item_type = 'service'
WHERE item_type IS NULL;

-- Make item_type NOT NULL after setting defaults
ALTER TABLE public.invoice_items
ALTER COLUMN item_type SET NOT NULL;

-- Add index for better query performance
CREATE INDEX IF NOT EXISTS idx_invoice_items_item_type ON public.invoice_items(item_type);
CREATE INDEX IF NOT EXISTS idx_invoice_items_inventory_item_id ON public.invoice_items(inventory_item_id);

