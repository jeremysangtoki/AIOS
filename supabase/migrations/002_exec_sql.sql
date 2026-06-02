-- Read-only SQL helper for the Telegram agent's query_database tool.
-- Lets the AI OS answer ad-hoc data questions ("how many clients are in stage X?")
-- by running a SELECT and returning the rows as JSON.
--
-- Safety:
--   - Rejects anything that is not a SELECT / WITH at the database layer.
--   - Runs as the caller (NOT security definer), so it has exactly the
--     permissions of whoever calls it — no privilege escalation.
--   - The Telegram agent also guards at the app layer before calling this.

BEGIN;

CREATE OR REPLACE FUNCTION exec_sql(query text)
RETURNS jsonb
LANGUAGE plpgsql
AS $$
DECLARE
  result jsonb;
BEGIN
  IF query !~* '^\s*(select|with)\b' THEN
    RAISE EXCEPTION 'Only read-only SELECT queries are allowed.';
  END IF;

  IF query ~* '\b(insert|update|delete|drop|alter|truncate|create|grant|revoke|comment|copy)\b' THEN
    RAISE EXCEPTION 'Write or DDL statements are not allowed.';
  END IF;

  EXECUTE format('SELECT COALESCE(jsonb_agg(t), ''[]''::jsonb) FROM (%s) t', query)
    INTO result;

  RETURN result;
END;
$$;

GRANT EXECUTE ON FUNCTION exec_sql(text) TO service_role, authenticated;

COMMIT;
