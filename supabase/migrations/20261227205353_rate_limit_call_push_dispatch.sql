-- Rate-limit incoming-call push dispatch per call session and avoid duplicate rings.
alter table public.call_sessions
  add column if not exists push_attempts integer not null default 0
  check (push_attempts >= 0);

alter table public.call_sessions
  add column if not exists push_last_attempt_at timestamptz;

alter table public.call_sessions
  add column if not exists push_sent_at timestamptz;

create or replace function public.claim_call_push_dispatch(
  p_session_id uuid,
  p_caller_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_count integer;
begin
  update public.call_sessions
  set push_attempts = push_attempts + 1,
      push_last_attempt_at = pg_catalog.clock_timestamp()
  where id = p_session_id
    and caller_id = p_caller_id
    and status = 'pending'
    and expires_at > pg_catalog.clock_timestamp()
    and push_sent_at is null
    and push_attempts < 3
    and (
      push_last_attempt_at is null
      or push_last_attempt_at < pg_catalog.clock_timestamp() - interval '30 seconds'
    );

  get diagnostics v_count = row_count;
  return v_count > 0;
end;
$function$;

revoke all on function public.claim_call_push_dispatch(uuid,uuid) from public, anon, authenticated;
grant execute on function public.claim_call_push_dispatch(uuid,uuid) to service_role;
