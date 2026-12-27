-- Isolated staging support for member message and incoming-call web push.
-- No production schema, keys, subscriptions, or delivery queues are modified.

create table if not exists public.call_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth_key text not null,
  device_label text not null default 'Appareil',
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index if not exists call_push_subscriptions_user_id_idx
  on public.call_push_subscriptions(user_id);
alter table public.call_push_subscriptions enable row level security;
revoke all on public.call_push_subscriptions from public, anon, authenticated;
grant all on public.call_push_subscriptions to service_role;

create table if not exists public.message_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth_key text not null,
  device_label text not null default 'Appareil',
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index if not exists message_push_subscriptions_user_idx
  on public.message_push_subscriptions(user_id);
alter table public.message_push_subscriptions enable row level security;
revoke all on public.message_push_subscriptions from public, anon, authenticated;
grant all on public.message_push_subscriptions to service_role;

create table if not exists public.message_push_queue (
  message_id bigint primary key references public.messages(id) on delete cascade,
  created_at timestamptz not null default now(),
  attempts integer not null default 0 check (attempts >= 0),
  processing_at timestamptz,
  delivered_at timestamptz,
  last_error text
);
create index if not exists message_push_queue_pending_idx
  on public.message_push_queue(created_at) where delivered_at is null;
alter table public.message_push_queue enable row level security;
revoke all on public.message_push_queue from public, anon, authenticated;
grant all on public.message_push_queue to service_role;

create or replace function public.claim_message_push(p_message_id bigint)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare v_count integer;
begin
  update public.message_push_queue
  set processing_at = clock_timestamp(), attempts = attempts + 1
  where message_id = p_message_id
    and delivered_at is null
    and attempts < 12
    and (processing_at is null or processing_at < clock_timestamp() - interval '10 minutes');
  get diagnostics v_count = row_count;
  return v_count > 0;
end;
$function$;
revoke all on function public.claim_message_push(bigint) from public, anon, authenticated;
grant execute on function public.claim_message_push(bigint) to service_role;

create or replace function private.enqueue_member_message_push()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare hook_secret text;
project_url text;
begin
  if new.de is null or new.a is null or new.de = new.a or new.media_type = 'call' then
    return new;
  end if;
  insert into public.message_push_queue(message_id)
  values (new.id)
  on conflict (message_id) do nothing;
  select decrypted_secret into hook_secret
  from vault.decrypted_secrets
  where name = 'malachite_push_hook'
  limit 1;
  select decrypted_secret into project_url
  from vault.decrypted_secrets
  where name = 'malachite_push_project_url'
  limit 1;
  if hook_secret is not null and length(hook_secret) > 0
     and project_url is not null and length(trim(project_url)) > 0 then
    perform net.http_post(
      url := rtrim(project_url, '/') || '/functions/v1/malachite-message-push',
      headers := jsonb_build_object('Content-Type','application/json','x-malachite-hook',hook_secret),
      body := jsonb_build_object('action','message','message_id',new.id)
    );
  else
    raise warning 'Malachite message push configuration is incomplete; message % remains queued.', new.id;
  end if;
  return new;
exception when others then
  raise warning 'Malachite message push enqueue/dispatch failed for message %: %', new.id, SQLERRM;
  return new;
end;
$function$;
revoke all on function private.enqueue_member_message_push() from public, anon, authenticated;
drop trigger if exists trg_enqueue_member_message_push on public.messages;
create trigger trg_enqueue_member_message_push
after insert on public.messages
for each row execute function private.enqueue_member_message_push();
