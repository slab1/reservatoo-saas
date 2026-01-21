-- Add combination_id to reservations
ALTER TABLE public.reservations
    ADD COLUMN IF NOT EXISTS combination_id UUID REFERENCES public.table_combinations(id) ON DELETE SET NULL;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_reservations_combination_id ON public.reservations(combination_id);

-- Drop the CHECK (you already attempted this, keep it)
ALTER TABLE public.reservations
  DROP CONSTRAINT IF EXISTS guest_count_vs_table_capacity;

-- Create function to validate guest_count
CREATE OR REPLACE FUNCTION public.validate_reservation_guest_count()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  allowed_capacity integer := 100; -- fallback default
  combo_table_ids uuid[];
  sum_capacity integer;
BEGIN
  -- If table_id provided, get that table's capacity
  IF NEW.table_id IS NOT NULL THEN
    SELECT COALESCE(capacity, 100) INTO allowed_capacity
    FROM public.tables
    WHERE id = NEW.table_id;

    IF allowed_capacity IS NULL THEN
      allowed_capacity := 100;
    END IF;

    IF NEW.guest_count > allowed_capacity THEN
      RAISE EXCEPTION 'guest_count (%) exceeds table (%) capacity (%)', NEW.guest_count, NEW.table_id, allowed_capacity;
    END IF;

    RETURN NEW;
  END IF;

  -- If combination_id provided, sum capacities of tables in combination
  IF NEW.combination_id IS NOT NULL THEN
    SELECT table_ids INTO combo_table_ids
    FROM public.table_combinations
    WHERE id = NEW.combination_id;

    IF combo_table_ids IS NULL THEN
      RAISE EXCEPTION 'combination % not found or has no tables', NEW.combination_id;
    END IF;

    SELECT COALESCE(SUM(COALESCE(t.capacity, 100)), 0) INTO sum_capacity
    FROM public.tables t
    WHERE t.id = ANY(combo_table_ids);

    -- If no tables found, treat capacity as 0 (or change behavior if desired)
    IF sum_capacity <= 0 THEN
      RAISE EXCEPTION 'combination % has no valid tables or zero capacity', NEW.combination_id;
    END IF;

    IF NEW.guest_count > sum_capacity THEN
      RAISE EXCEPTION 'guest_count (%) exceeds combination (%) capacity (%)', NEW.guest_count, NEW.combination_id, sum_capacity;
    END IF;

    RETURN NEW;
  END IF;

  -- Neither table nor combination specified: allow (you allowed this previously)
  RETURN NEW;
END;
$$;

-- Attach trigger to reservations to run before insert or update
DROP TRIGGER IF EXISTS trg_validate_reservation_guest_count ON public.reservations;

CREATE TRIGGER trg_validate_reservation_guest_count
BEFORE INSERT OR UPDATE ON public.reservations
FOR EACH ROW
EXECUTE FUNCTION public.validate_reservation_guest_count();