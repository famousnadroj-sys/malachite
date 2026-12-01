-- Call lifecycle mutations must pass through the SECURITY DEFINER RPC.
-- The production client already uses update_my_call_session_status for
-- accept/reject/expire/end; direct table UPDATE is not required.
revoke update on table public.call_sessions from authenticated, anon;
revoke update (id, caller_id, callee_id, room, mode, status, created_at, expires_at, ended_at)
  on table public.call_sessions from authenticated, anon;
drop policy if exists "call participants can update" on public.call_sessions;
