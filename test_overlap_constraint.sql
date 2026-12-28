-- Test script for the no_table_overlap exclusion constraint
-- This test verifies that two concurrent inserts for the same table_id,
-- same date/time, result in a constraint violation (23P01).

-- Step 1: Insert the first reservation
-- This should succeed
INSERT INTO public.reservations (
    id,
    user_id,
    restaurant_id,
    table_id,
    reservation_date,
    reservation_time,
    guest_count,
    status
) VALUES (
    gen_random_uuid(),
    '00000000-0000-0000-0000-000000000001'::uuid,
    '00000000-0000-0000-0000-000000000002'::uuid,
    '00000000-0000-0000-0000-000000000003'::uuid,  -- table_id
    '2025-01-15'::date,
    '18:00:00'::time,
    2,
    'pending'
);

-- Step 2: Attempt to insert a second reservation for the same table, date, and time
-- This should FAIL with SQLSTATE 23P01 (exclusion violation)
DO $$
BEGIN
    INSERT INTO public.reservations (
        id,
        user_id,
        restaurant_id,
        table_id,
        reservation_date,
        reservation_time,
        guest_count,
        status
    ) VALUES (
        gen_random_uuid(),
        '00000000-0000-0000-0000-000000000004'::uuid,
        '00000000-0000-0000-0000-000000000005'::uuid,
        '00000000-0000-0000-0000-000000000003'::uuid,  -- same table_id
        '2025-01-15'::date,
        '18:00:00'::time,  -- same time (overlapping)
        2,
        'pending'
    );
    RAISE NOTICE 'SUCCESS: Second insert succeeded (no constraint violation)';
EXCEPTION WHEN unique_violation THEN
    RAISE NOTICE 'CONSTRAINT VIOLATION: Caught unique_violation';
    GET STACKED DIAGNOSTICS CONTEXT = PG_EXCEPTION_CONTEXT;
    RAISE NOTICE 'Error detail: %', PG_EXCEPTION_CONTEXT;
WHEN exclusion_violation THEN
    RAISE NOTICE 'CONSTRAINT VIOLATION: Caught exclusion_violation (23P01)';
    RAISE NOTICE 'The overlap constraint is working correctly!';
WHEN OTHERS THEN
    RAISE NOTICE 'OTHER ERROR: %', SQLERRM;
END $$;

-- Step 3: Verify the first reservation still exists
SELECT id, status, reservation_date, reservation_time, table_id
FROM public.reservations
WHERE table_id = '00000000-0000-0000-0000-000000000003'::uuid
  AND reservation_date = '2025-01-15'::date
  AND reservation_time = '18:00:00'::time;