-- Enable password security features to address security linter warning
-- This enables leaked password protection and password strength requirements

-- Enable password strength requirements and leaked password protection
UPDATE auth.config 
SET 
  password_min_length = 8,
  password_require_uppercase = true,
  password_require_lowercase = true, 
  password_require_numbers = true,
  password_require_symbols = false,
  password_leaked_password_protection = true
WHERE true;