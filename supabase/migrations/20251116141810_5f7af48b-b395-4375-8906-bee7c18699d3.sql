-- Migrate existing roles from profiles to user_roles
-- Only insert if not already exists in user_roles
INSERT INTO public.user_roles (user_id, role)
SELECT id, role
FROM public.profiles
WHERE role IS NOT NULL
ON CONFLICT (user_id, role) DO NOTHING;

-- Drop the role column from profiles table
ALTER TABLE public.profiles DROP COLUMN IF EXISTS role;

-- Add comment for security
COMMENT ON TABLE public.user_roles IS 'User roles stored separately for security - prevents privilege escalation attacks';