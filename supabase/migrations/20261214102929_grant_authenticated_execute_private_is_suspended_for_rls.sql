-- The profiles SELECT policy calls this private SECURITY DEFINER helper.
-- Keep it unavailable to anon; authenticated needs EXECUTE for policy evaluation.
-- The private schema is not exposed through the public Data API.
GRANT EXECUTE ON FUNCTION private.is_suspended(uuid) TO authenticated;
