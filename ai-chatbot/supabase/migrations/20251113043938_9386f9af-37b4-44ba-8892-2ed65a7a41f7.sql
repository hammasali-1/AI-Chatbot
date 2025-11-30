-- Create table for customizable page content
CREATE TABLE public.page_content (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  page_name text NOT NULL UNIQUE,
  title text NOT NULL,
  content text NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.page_content ENABLE ROW LEVEL SECURITY;

-- Anyone can view page content
CREATE POLICY "Anyone can view page content"
ON public.page_content
FOR SELECT
USING (true);

-- Only admins can update page content
CREATE POLICY "Admins can update page content"
ON public.page_content
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Only admins can insert page content
CREATE POLICY "Admins can insert page content"
ON public.page_content
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Add trigger for updated_at
CREATE TRIGGER update_page_content_updated_at
BEFORE UPDATE ON public.page_content
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default content for About and Contact pages
INSERT INTO public.page_content (page_name, title, content) VALUES
('about', 'About Us', 'Welcome to our AI Coding Assistant! We help developers write better code faster with the power of AI.'),
('contact', 'Contact Us', 'Get in touch with us for any questions or support. Email: support@example.com');
