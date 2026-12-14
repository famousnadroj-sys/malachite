-- Suspension state is private moderation metadata. Callers must not be able
-- to probe arbitrary accounts through the private helper directly. Trusted
-- SECURITY DEFINER application functions continue to call it as its owner.
begin;
revoke execute on function private.is_suspended(uuid) from public, anon, authenticated;
commit;
