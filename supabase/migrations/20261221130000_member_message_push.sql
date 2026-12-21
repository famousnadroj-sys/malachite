-- Secure, durable and idempotent member message push delivery. Reuses existing VAPID secrets and device subscriptions.
-- Keep message subscriptions separate from call subscriptions so opting into messages never enables call alerts.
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
alter table public.message_push_subscriptions enable row level security;
revoke all on table public.message_push_subscriptions from public, anon, authenticated;
grant all on table public.message_push_subscriptions to service_role;
create index if not exists message_push_subscriptions_user_idx on public.message_push_subscriptions(user_id);

create table if not exists public.message_push_queue (
  message_id bigint primary key references public.messages(id) on delete cascade,
  created_at timestamptz not null default now(),
  attempts integer not null default 0 check (attempts >= 0),
  processing_at timestamptz,
  delivered_at timestamptz,
  last_error text
);
alter table public.message_push_queue enable row level security;
revoke all on table public.message_push_queue from public, anon, authenticated;
grant all on table public.message_push_queue to service_role;
create index if not exists message_push_queue_pending_idx on public.message_push_queue(created_at) where delivered_at is null;

create or replace function public.update_my_app_settings(p_settings jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid(); v_existing jsonb; v_settings jsonb;
  v_key text; v_value jsonb; v_number numeric;
begin
  if v_uid is null then raise exception 'Authentification requise'; end if;
  if p_settings is null or jsonb_typeof(p_settings) <> 'object' then raise exception 'Réglages invalides'; end if;
  if (p_settings - array['text_scale','photo_scale','density_scale','theme_index','notif_sound','notif_vibration','message_push_enabled','reduced_effects','data_saver']::text[]) <> '{}'::jsonb then
    raise exception 'Réglage non autorisé';
  end if;
  for v_key, v_value in select key, value from jsonb_each(p_settings) loop
    if v_key in ('text_scale','photo_scale','density_scale','theme_index') then
      if jsonb_typeof(v_value) <> 'number' then raise exception 'Valeur numérique invalide'; end if;
      v_number := (v_value #>> '{}')::numeric;
      if trunc(v_number) <> v_number then raise exception 'Valeur entière requise'; end if;
      if v_key = 'text_scale' and (v_number < 85 or v_number > 120 or mod(v_number,5) <> 0) then raise exception 'Échelle de texte invalide'; end if;
      if v_key = 'photo_scale' and (v_number < 65 or v_number > 100 or mod(v_number,5) <> 0) then raise exception 'Échelle photo invalide'; end if;
      if v_key = 'density_scale' and (v_number < 80 or v_number > 110 or mod(v_number,5) <> 0) then raise exception 'Densité invalide'; end if;
      if v_key = 'theme_index' and (v_number < 0 or v_number > 9) then raise exception 'Thème invalide'; end if;
    elsif v_key in ('notif_sound','notif_vibration','message_push_enabled','reduced_effects','data_saver') then
      if jsonb_typeof(v_value) <> 'boolean' then raise exception 'Valeur booléenne invalide'; end if;
    end if;
  end loop;
  select coalesce(prefs, '{}'::jsonb) into v_existing from public.prives where id = v_uid for update;
  if not found then raise exception 'Profil privé introuvable'; end if;
  v_settings := coalesce(v_existing->'app_settings','{}'::jsonb) || p_settings;
  update public.prives set prefs = v_existing || jsonb_build_object('app_settings',v_settings) where id = v_uid;
  return v_settings;
end;
$function$;
revoke all on function public.update_my_app_settings(jsonb) from public, anon, authenticated;
grant execute on function public.update_my_app_settings(jsonb) to authenticated, service_role;

create or replace function public.claim_message_push(p_message_id bigint)
returns boolean language plpgsql security definer set search_path = ''
as $function$
declare v_count integer;
begin
  update public.message_push_queue
  set processing_at = clock_timestamp(), attempts = attempts + 1
  where message_id = p_message_id and delivered_at is null and attempts < 12
    and (processing_at is null or processing_at < clock_timestamp() - interval '10 minutes');
  get diagnostics v_count = row_count;
  return v_count > 0;
end;
$function$;
revoke all on function public.claim_message_push(bigint) from public, anon, authenticated;
grant execute on function public.claim_message_push(bigint) to service_role;

create or replace function private.enqueue_member_message_push()
returns trigger language plpgsql security definer set search_path = ''
as $function$
declare hook_secret text;
begin
  if new.de is null or new.a is null or new.de = new.a or new.media_type = 'call' then return new; end if;
  insert into public.message_push_queue(message_id) values (new.id) on conflict (message_id) do nothing;
  select decrypted_secret into hook_secret from vault.decrypted_secrets where name = 'malachite_push_hook' limit 1;
  if hook_secret is not null and length(hook_secret) > 0 then
    perform net.http_post(
      url := 'https://tscsmemsvgacqioncash.supabase.co/functions/v1/malachite-message-push',
      headers := jsonb_build_object('Content-Type','application/json','x-malachite-hook',hook_secret),
      body := jsonb_build_object('action','message','message_id',new.id)
    );
  else
    raise warning 'Malachite message push hook secret is missing; message % remains queued.', new.id;
  end if;
  return new;
exception when others then
  raise warning 'Malachite message push enqueue/dispatch failed for message %: %', new.id, SQLERRM;
  return new;
end;
$function$;
revoke all on function private.enqueue_member_message_push() from public, anon, authenticated;
drop trigger if exists trg_enqueue_member_message_push on public.messages;
create trigger trg_enqueue_member_message_push after insert on public.messages
for each row execute function private.enqueue_member_message_push();

create or replace function private.dispatch_pending_member_message_push()
returns void language plpgsql security definer set search_path = ''
as $function$
declare hook_secret text; queued record;
begin
  select decrypted_secret into hook_secret from vault.decrypted_secrets where name = 'malachite_push_hook' limit 1;
  if hook_secret is null or length(hook_secret) = 0 then return; end if;
  for queued in
    select message_id from public.message_push_queue
    where delivered_at is null and attempts < 12
      and (processing_at is null or processing_at < now() - interval '10 minutes')
    order by created_at asc limit 30
  loop
    begin
      perform net.http_post(
        url := 'https://tscsmemsvgacqioncash.supabase.co/functions/v1/malachite-message-push',
        headers := jsonb_build_object('Content-Type','application/json','x-malachite-hook',hook_secret),
        body := jsonb_build_object('action','message','message_id',queued.message_id)
      );
    exception when others then
      raise warning 'Malachite message push retry dispatch failed for message %: %', queued.message_id, SQLERRM;
    end;
  end loop;
end;
$function$;
revoke all on function private.dispatch_pending_member_message_push() from public, anon, authenticated;

DO $schedule$
declare existing_job record;
begin
  for existing_job in select jobid from cron.job where jobname = 'malachite-member-message-push-retry' loop
    perform cron.unschedule(existing_job.jobid);
  end loop;
  perform cron.schedule('malachite-member-message-push-retry', '* * * * *', 'select private.dispatch_pending_member_message_push();');
end;
$schedule$;
