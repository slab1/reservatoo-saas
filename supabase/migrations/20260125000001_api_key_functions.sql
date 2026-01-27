-- Function to generate a secure random string for the API key
CREATE OR REPLACE FUNCTION public.generate_random_key(length int DEFAULT 32)
RETURNS text AS $$
DECLARE
  chars text := 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  result text := '';
  i int;
BEGIN
  FOR i IN 1..length LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
  END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql VOLATILE;

-- Function for users to create a new API key
-- This returns the plain text key once, and stores only the hash
CREATE OR REPLACE FUNCTION public.create_api_key(key_name text)
RETURNS TABLE (
  id uuid,
  prefix text,
  secret text
) AS $$
DECLARE
  new_key text;
  new_prefix text;
  new_id uuid;
BEGIN
  -- Generate a new key (prefix_secret)
  new_prefix := 'rt_';
  new_key := generate_random_key(32);
  
  -- Insert into api_keys table
  INSERT INTO public.api_keys (
    user_id,
    name,
    key_prefix,
    key_hash,
    is_active
  ) VALUES (
    auth.uid(),
    key_name,
    new_prefix,
    encode(digest(new_prefix || new_key, 'sha256'), 'hex'),
    true
  ) RETURNING public.api_keys.id INTO new_id;

  RETURN QUERY SELECT new_id, new_prefix, new_key;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Comment for documentation
COMMENT ON FUNCTION public.create_api_key IS 'Generates a new API key, stores its hash, and returns the plain text key once.';
