-- Enable realtime for work_orders table
ALTER PUBLICATION supabase_realtime ADD TABLE public.work_orders;

-- Enable realtime for invoices table
ALTER PUBLICATION supabase_realtime ADD TABLE public.invoices;

COMMENT ON TABLE public.work_orders IS 'Work orders table with realtime enabled for dashboard stats';
COMMENT ON TABLE public.invoices IS 'Invoices table with realtime enabled for dashboard stats';