-- Remove ingredients and stock_levels from supabase_realtime publication.
-- PG16 has no IF EXISTS on ALTER PUBLICATION DROP TABLE, so guard per table.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'ingredients') THEN
    ALTER PUBLICATION supabase_realtime DROP TABLE public.ingredients;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'stock_levels') THEN
    ALTER PUBLICATION supabase_realtime DROP TABLE public.stock_levels;
  END IF;
END $$;