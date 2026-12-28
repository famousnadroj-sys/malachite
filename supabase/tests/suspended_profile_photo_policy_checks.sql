-- Regression: suspended members cannot replace their published profile photos.
CREATE OR REPLACE FUNCTION storage.foldername(p_name text)
RETURNS text[] LANGUAGE sql IMMUTABLE AS $$
 SELECT string_to_array(trim(both '/' from p_name), '/')[1:greatest(array_length(string_to_array(trim(both '/' from p_name), '/'),1)-1,0)]
$$;

DO $$
DECLARE
  v_policy text;
BEGIN
  SELECT qual || ' ' || with_check
    INTO v_policy
  FROM pg_policies
  WHERE schemaname='storage'
    AND tablename='objects'
    AND policyname='profile photos update own'
    AND cmd='UPDATE';

  IF v_policy IS NULL THEN
    RAISE EXCEPTION 'profile photo update policy missing';
  END IF;
  IF v_policy NOT ILIKE '%is_suspended%' THEN
    RAISE EXCEPTION 'profile photo update policy must block suspended accounts';
  END IF;
  IF v_policy NOT ILIKE '%auth.uid%' THEN
    RAISE EXCEPTION 'profile photo update policy must remain owner-scoped';
  END IF;
END
$$;
