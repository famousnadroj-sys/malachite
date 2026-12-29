-- Trigger functions are invoked by PostgreSQL triggers, not by PostgREST clients.
-- Remove inherited/default client execution privileges from these private functions.
REVOKE ALL ON FUNCTION private.notify_admin_new_payment_push() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.signalement_guard() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.signalement_log() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.sync_login_name_from_auth() FROM PUBLIC, anon, authenticated;
