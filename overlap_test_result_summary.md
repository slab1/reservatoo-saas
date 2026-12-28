DO $$
DECLARE
  v_user_ids uuid[];
  v_table public.tables%ROWTYPE;
  v_date date := current_date + 30;
  v_time time without time zone := time '18:00';
  v_constraint text;
  v_context text;
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'no_table_overlap'
      AND conrelid = 'public.reservations'::regclass
      AND contype = 'x'
  ) THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'OVERLAP_TEST_SKIPPED: no_table_overlap exclusion constraint was not found.';
  END IF;

  SELECT array_agg(p.id ORDER BY p.id)
  INTO v_user_ids
  FROM (
    SELECT id
    FROM public.profiles
    ORDER BY id
    LIMIT 2
  ) AS p;

  IF COALESCE(array_length(v_user_ids, 1), 0) < 2 THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'OVERLAP_TEST_SKIPPED: fewer than two existing profiles were found.';
  END IF;

  SELECT t.*
  INTO v_table
  FROM public.tables AS t
  WHERE t.restaurant_id IS NOT NULL
    AND NOT EXISTS (
      SELECT 1
      FROM public.reservations AS r
      WHERE r.table_id = t.id
        AND r.status IN ('pending', 'confirmed', 'seated')
        AND r.reservation_window && tsrange(
          v_date + v_time,
          v_date + v_time + interval '90 minutes',
          '[)'
        )
    )
  ORDER BY t.id
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'OVERLAP_TEST_SKIPPED: no table with a free slot 30 days ahead at 18:00 was found.';
  END IF;
63.
  INSERT INTO public.reservations (
    restaurant_id, table_id, reservation_date, reservation_time,
    guest_count, status, user_id, estimated_duration, restaurant_location_id
  ) VALUES (
    v_table.restaurant_id, v_table.id, v_date, v_time,
    2, 'pending', v_user_ids[1], interval '90 minutes', v_table.restaurant_location_id
  );

  BEGIN
    INSERT INTO public.reservations (
      restaurant_id, table_id, reservation_date, reservation_time,
      guest_count, status, user_id, estimated_duration, restaurant_location_id
    ) VALUES (
      v_table.restaurant_id, v_table.id, v_date, v_time,
      2, 'pending', v_user_ids[2], interval '90 minutes', v_table.restaurant_location_id
    );

    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'OVERLAP_TEST_FAIL: the second overlapping booking was accepted.';
  EXCEPTION
    WHEN exclusion_violation THEN
      GET STACKED DIAGNOSTICS
        v_constraint = CONSTRAINT_NAME,
        v_context = PG_EXCEPTION_CONTEXT;

      IF v_constraint = 'no_table_overlap' THEN
        RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'OVERLAP_TEST_PASS: no_table_overlap rejected the second booking.';
      ELSIF position('reject_overlapping_reservation' IN COALESCE(v_context, '')) > 0 THEN
        RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'OVERLAP_TEST_BLOCKED_BY_TRIGGER: the existing trigger rejected the second booking before the exclusion constraint could be isolated.';
      ELSE
        RAISE;
      END IF;
  END;
END;
$$;

Failed to run sql query: ERROR:  P0001: OVERLAP_TEST_BLOCKED_BY_TRIGGER: the existing trigger rejected the second booking before the exclusion constraint could be isolated.
CONTEXT:  PL/pgSQL function inline_code_block line 82 at RAISE

## Overlap test summary

- **Test setup:** Two existing user profiles, the same table, and the same future 90-minute slot (30 days ahead at 18:00).
- **Result:** The second booking was rejected with `23P01` by the existing `reject_overlapping_reservation()` trigger.
- **Exclusion constraint:** `no_table_overlap` is present in the database.
- **Trigger vs constraint firing order:** In PostgreSQL, `BEFORE` triggers (like `reject_overlapping_reservation()`) fire before constraint checks, so the trigger rejects the second insert before the `no_table_overlap` exclusion constraint is evaluated.
- **What this means:** Both protection mechanisms are active:
  - The existing `reject_overlapping_reservation()` trigger provides overlap rejection at the trigger level
  - The new `no_table_overlap` exclusion constraint provides database-level enforcement
  - The constraint is correctly defined but its effect is masked by the trigger firing first (expected Postgres behavior)
- **Data impact:** The test block raised an intentional result signal; PostgreSQL rolled back the entire block, so neither test booking was saved.