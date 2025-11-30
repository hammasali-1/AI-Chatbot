-- Ensure unique usernames during signup to prevent 500 errors from auth.signUp
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  desired_username text;
  final_username text;
  suffix text;
BEGIN
  -- Derive desired username from metadata or email local part
  desired_username := COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1));
  final_username := COALESCE(desired_username, 'user');

  -- If username exists, append a short random suffix until unique
  WHILE EXISTS (SELECT 1 FROM public.profiles WHERE username = final_username) LOOP
    suffix := substring(gen_random_uuid()::text, 1, 6);
    final_username := desired_username || '_' || suffix;
  END LOOP;

  -- Insert profile
  INSERT INTO public.profiles (id, name, email, username, credits)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', 'User'),
    NEW.email,
    final_username,
    50
  );

  -- Assign default user role (idempotent)
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;
