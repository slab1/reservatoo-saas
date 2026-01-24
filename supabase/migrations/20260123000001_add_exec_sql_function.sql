-- Create the exec_sql function to allow administrative SQL operations
-- This is used by the Database Manager, SQL Editor, and Schema Browser
-- SECURITY DEFINER is used so it runs with the privileges of the creator
-- It should be used with caution and ideally restricted to admin users

CREATE OR REPLACE FUNCTION exec_sql(sql_query text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result jsonb;
BEGIN
  -- Basic security check and semicolon stripping
  -- Strip trailing semicolon to allow wrapping in subquery
  sql_query := regexp_replace(sql_query, ';\s*$', '');

  IF sql_query ILIKE 'SELECT%' OR sql_query ILIKE 'WITH%' THEN
    EXECUTE 'SELECT jsonb_agg(t) FROM (' || sql_query || ') t' INTO result;
  ELSE
    EXECUTE sql_query;
    result := jsonb_build_object('status', 'success', 'message', 'Command executed successfully');
  END IF;
  
  -- If SELECT returned no rows, jsonb_agg returns NULL. Return an empty array instead.
  IF result IS NULL THEN
    result := '[]'::jsonb;
  END IF;
  
  RETURN result;
END;
$$;

-- Grant execution to authenticated users (further role checks should be done in the application)
GRANT EXECUTE ON FUNCTION exec_sql(text) TO authenticated;
GRANT EXECUTE ON FUNCTION exec_sql(text) TO service_role;
