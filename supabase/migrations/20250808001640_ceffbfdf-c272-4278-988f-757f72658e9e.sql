-- Fix the remaining functions with mutable search paths
-- Check which functions still need search_path set

-- Fix the trigger function that has mutable search path
CREATE OR REPLACE FUNCTION public.update_stock_level_on_transaction()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER  
SET search_path = public
AS $function$
BEGIN
  -- Update or insert stock level
  INSERT INTO stock_levels (ingredient_id, restaurant_location_id, current_quantity, last_updated, last_updated_by)
  VALUES (NEW.ingredient_id, NEW.restaurant_location_id, NEW.quantity_change, NEW.created_at, NEW.created_by)
  ON CONFLICT (ingredient_id, restaurant_location_id)
  DO UPDATE SET
    current_quantity = stock_levels.current_quantity + NEW.quantity_change,
    last_updated = NEW.created_at,
    last_updated_by = NEW.created_by;

  RETURN NEW;
END;
$function$;

-- Fix the user_roles function that returns bigint instead of uuid
CREATE OR REPLACE FUNCTION public.user_roles(user_id uuid, required_role text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
    user_role TEXT;
BEGIN
    SELECT role INTO user_role FROM public.user_roles WHERE user_id = user_id;
    RETURN user_role = required_role OR 
           (user_role = 'admin' AND required_role IN ('manager', 'staff', 'user')) OR
           (user_role = 'manager' AND required_role IN ('staff', 'user')) OR
           (user_role = 'staff' AND required_role = 'user');
END;
$function$;