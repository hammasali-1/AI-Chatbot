-- Add status column to profiles table
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active';

-- Add check constraint for status
ALTER TABLE public.profiles ADD CONSTRAINT profiles_status_check CHECK (status IN ('active', 'inactive'));

-- Create contact_info table for admin to manage contact details
CREATE TABLE IF NOT EXISTS public.contact_info (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  phone text,
  address text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on contact_info
ALTER TABLE public.contact_info ENABLE ROW LEVEL SECURITY;

-- Anyone can view contact info
CREATE POLICY "Anyone can view contact info"
ON public.contact_info
FOR SELECT
USING (true);

-- Only admins can update contact info
CREATE POLICY "Admins can update contact info"
ON public.contact_info
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Only admins can insert contact info
CREATE POLICY "Admins can insert contact info"
ON public.contact_info
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Insert default contact info
INSERT INTO public.contact_info (email, phone, address)
VALUES ('contact@example.com', '+1 (555) 123-4567', '123 Main Street, City, Country')
ON CONFLICT DO NOTHING;

-- Update the updated_at trigger for contact_info
CREATE TRIGGER update_contact_info_updated_at
BEFORE UPDATE ON public.contact_info
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();