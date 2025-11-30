-- Fix 1: Add INSERT policy to profiles table (CRITICAL - blocks signups)
CREATE POLICY "Users can insert their own profile during signup"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Fix 2: Create auth_config table for admin to control login/signup
CREATE TABLE public.auth_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  login_enabled boolean NOT NULL DEFAULT true,
  signup_enabled boolean NOT NULL DEFAULT true,
  login_start_time timestamp with time zone,
  login_end_time timestamp with time zone,
  signup_start_time timestamp with time zone,
  signup_end_time timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Insert default config
INSERT INTO public.auth_config (login_enabled, signup_enabled) VALUES (true, true);

-- Enable RLS on auth_config
ALTER TABLE public.auth_config ENABLE ROW LEVEL SECURITY;

-- Everyone can read auth config (needed for login/signup forms)
CREATE POLICY "Anyone can view auth config"
  ON public.auth_config
  FOR SELECT
  TO authenticated, anon
  USING (true);

-- Only admins can update auth config
CREATE POLICY "Admins can update auth config"
  ON public.auth_config
  FOR UPDATE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'))
  WITH CHECK (has_role(auth.uid(), 'admin'));

-- Add trigger for updated_at
CREATE TRIGGER update_auth_config_updated_at
  BEFORE UPDATE ON public.auth_config
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Fix 3: Add function to check if auth is allowed
CREATE OR REPLACE FUNCTION public.is_auth_allowed(auth_type text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  config_record record;
  is_enabled boolean;
  start_time timestamp with time zone;
  end_time timestamp with time zone;
BEGIN
  SELECT * INTO config_record FROM public.auth_config LIMIT 1;
  
  IF auth_type = 'login' THEN
    is_enabled := config_record.login_enabled;
    start_time := config_record.login_start_time;
    end_time := config_record.login_end_time;
  ELSIF auth_type = 'signup' THEN
    is_enabled := config_record.signup_enabled;
    start_time := config_record.signup_start_time;
    end_time := config_record.signup_end_time;
  ELSE
    RETURN false;
  END IF;
  
  -- Check if disabled
  IF NOT is_enabled THEN
    RETURN false;
  END IF;
  
  -- Check time windows if set
  IF start_time IS NOT NULL AND now() < start_time THEN
    RETURN false;
  END IF;
  
  IF end_time IS NOT NULL AND now() > end_time THEN
    RETURN false;
  END IF;
  
  RETURN true;
END;
$$;