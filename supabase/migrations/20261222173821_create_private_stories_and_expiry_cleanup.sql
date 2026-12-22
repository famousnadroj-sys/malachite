-- MALACHITE Stories — private staging-first schema.
-- This migration mirrors the schema validated in the dedicated test project.
-- Do not apply to production without a separate owner-approved release.

begin;

create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  media_type text not null check (media_type in ('text','image','video')),
  media_path text,
  caption text not null default '' check (char_length(caption) <= 400),
  audience_mode text not null default 'matches' check (audience_mode in ('matches','custom')),
  audience_user_ids uuid[] not null default '{}'::uuid[],
  excluded_user_ids uuid[] not null default '{}'::uuid[],
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  constraint stories_audience_size check (
    cardinality(audience_user_ids) <= 500 and cardinality(excluded_user_ids) <= 500
  ),
  constraint stories_media_consistency check (
    (media_type = 'text' and media_path is null and char_length(btrim(caption)) > 0)
    or
    (media_type in ('image','video') and media_path is not null
      and char_length(media_path) between 1 and 500)
  ),
  constraint stories_no_self_audience check (
    not (owner_id = any(audience_user_ids))
    and not (owner_id = any(excluded_user_ids))
  )
);

create table if not exists public.story_views (
  story_id uuid not null references public.stories(id) on delete cascade,
  viewer_id uuid not null references auth.users(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (story_id, viewer_id)
);

create table if not exists public.story_reactions (
  story_id uuid not null references public.stories(id) on delete cascade,
  reactor_id uuid not null references auth.users(id) on delete cascade,
  emoji text not null check (emoji in ('❤️','😍','😂','👏','🔥','🥰')),
  created_at timestamptz not null default now(),
  primary key (story_id, reactor_id)
);

create index if not exists stories_expiry_idx on public.stories (expires_at);
create index if not exists stories_owner_expiry_idx on public.stories (owner_id, expires_at desc);

alter table public.stories enable row level security;
alter table public.story_views enable row level security;
alter table public.story_reactions enable row level security;

create or replace function private.can_view_story(p_story_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.stories s
    where s.id = p_story_id
      and s.expires_at > now()
      and not private.is_suspended(s.owner_id)
      and (
        s.owner_id = (select auth.uid())
        or (
          (select auth.uid()) is not null
          and not private.is_suspended((select auth.uid()))
          and not public.is_blocked_with(s.owner_id)
          and (
            (s.audience_mode = 'matches' and public.est_match(s.owner_id))
            or (
              s.audience_mode = 'custom'
              and (select auth.uid()) = any(s.audience_user_ids)
              and public.est_match(s.owner_id)
            )
          )
          and not ((select auth.uid()) = any(s.excluded_user_ids))
        )
      )
  );
$function$;

create or replace function public.my_story_match_candidates()
returns table(user_id uuid)
language sql
stable
security definer
set search_path = ''
as $function$
  select a.autre as user_id
  from public.avis_match a
  where auth.uid() is not null
    and a.user_id = (select auth.uid())
    and a.ok is true
    and not private.is_suspended((select auth.uid()))
    and not private.is_suspended(a.autre)
    and not public.is_blocked_with(a.autre)
    and public.est_match(a.autre)
  order by a.autre;
$function$;

create or replace function public.verify_story_cleanup_secret(p_secret text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select coalesce(
    exists (
      select 1 from vault.decrypted_secrets
      where name = 'malachite_story_cleanup_hook'
        and decrypted_secret = p_secret
        and length(p_secret) >= 48
    ),
    false
  );
$function$;

revoke all on function private.can_view_story(uuid) from public, anon;
grant execute on function private.can_view_story(uuid) to authenticated;
revoke all on function public.my_story_match_candidates() from public, anon;
grant execute on function public.my_story_match_candidates() to authenticated;
revoke all on function public.verify_story_cleanup_secret(text) from public, anon, authenticated;
grant execute on function public.verify_story_cleanup_secret(text) to service_role;

drop policy if exists stories_visible_to_audience on public.stories;
create policy stories_visible_to_audience on public.stories
for select to authenticated using (private.can_view_story(id));

drop policy if exists stories_owner_insert on public.stories;
create policy stories_owner_insert on public.stories
for insert to authenticated
with check (
  owner_id = (select auth.uid())
  and not private.is_suspended((select auth.uid()))
  and (media_path is null or (storage.foldername(media_path))[1] = (select auth.uid())::text)
);

drop policy if exists stories_owner_delete on public.stories;
create policy stories_owner_delete on public.stories
for delete to authenticated using (owner_id = (select auth.uid()));

drop policy if exists story_views_visible_to_viewer_or_owner on public.story_views;
create policy story_views_visible_to_viewer_or_owner on public.story_views
for select to authenticated
using (
  viewer_id = (select auth.uid())
  or exists (select 1 from public.stories s where s.id = story_views.story_id and s.owner_id = (select auth.uid()))
);

drop policy if exists story_views_insert_self on public.story_views;
create policy story_views_insert_self on public.story_views
for insert to authenticated
with check (
  viewer_id = (select auth.uid())
  and exists (select 1 from public.stories s where s.id = story_views.story_id and s.owner_id <> (select auth.uid()))
  and private.can_view_story(story_id)
);

drop policy if exists story_reactions_visible_to_reactor_or_owner on public.story_reactions;
create policy story_reactions_visible_to_reactor_or_owner on public.story_reactions
for select to authenticated
using (
  reactor_id = (select auth.uid())
  or exists (select 1 from public.stories s where s.id = story_reactions.story_id and s.owner_id = (select auth.uid()))
);

drop policy if exists story_reactions_insert_self on public.story_reactions;
create policy story_reactions_insert_self on public.story_reactions
for insert to authenticated
with check (
  reactor_id = (select auth.uid())
  and exists (select 1 from public.stories s where s.id = story_reactions.story_id and s.owner_id <> (select auth.uid()))
  and private.can_view_story(story_id)
);

drop policy if exists story_reactions_update_self on public.story_reactions;
create policy story_reactions_update_self on public.story_reactions
for update to authenticated
using (reactor_id = (select auth.uid()) and private.can_view_story(story_id))
with check (
  reactor_id = (select auth.uid())
  and exists (select 1 from public.stories s where s.id = story_reactions.story_id and s.owner_id <> (select auth.uid()))
  and private.can_view_story(story_id)
);

revoke all on table public.stories from anon, authenticated;
grant select (id, owner_id, media_type, media_path, caption, audience_mode, created_at, expires_at)
  on public.stories to authenticated;
grant insert (id, owner_id, media_type, media_path, caption, audience_mode, audience_user_ids, excluded_user_ids)
  on public.stories to authenticated;
grant delete on public.stories to authenticated;

revoke all on table public.story_views from anon, authenticated;
grant select, insert on public.story_views to authenticated;
revoke all on table public.story_reactions from anon, authenticated;
grant select, insert, update on public.story_reactions to authenticated;

grant all on table public.stories, public.story_views, public.story_reactions to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'story-media',
  'story-media',
  false,
  20971520,
  array['image/jpeg','image/png','image/webp','video/mp4','video/webm']::text[]
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists story_media_audience_read on storage.objects;
create policy story_media_audience_read on storage.objects
for select to authenticated
using (
  bucket_id = 'story-media'
  and exists (
    select 1 from public.stories s
    where s.media_path = objects.name
      and (storage.foldername(objects.name))[1] = s.owner_id::text
  )
);

drop policy if exists story_media_owner_upload on storage.objects;
create policy story_media_owner_upload on storage.objects
for insert to authenticated
with check (
  bucket_id = 'story-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and not private.is_suspended((select auth.uid()))
);

drop policy if exists story_media_owner_delete on storage.objects;
create policy story_media_owner_delete on storage.objects
for delete to authenticated
using (
  bucket_id = 'story-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);


-- Schedule cleanup only after the three staging/production-specific Vault values exist.
do $schedule$
declare
  v_url text;
  v_apikey text;
  v_hook text;
  v_job_id bigint;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name='malachite_story_cleanup_url';
  select decrypted_secret into v_apikey from vault.decrypted_secrets where name='malachite_story_cleanup_apikey';
  select decrypted_secret into v_hook from vault.decrypted_secrets where name='malachite_story_cleanup_hook';
  if v_url is not null and v_apikey is not null and v_hook is not null then
    select jobid into v_job_id from cron.job where jobname='malachite-story-expiry-cleanup';
    if v_job_id is not null then perform cron.unschedule(v_job_id); end if;
    perform cron.schedule(
      'malachite-story-expiry-cleanup',
      '*/5 * * * *',
      $job$
        select net.http_post(
          url := (select decrypted_secret from vault.decrypted_secrets where name='malachite_story_cleanup_url'),
          body := jsonb_build_object('scheduled_at', now()),
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'apikey', (select decrypted_secret from vault.decrypted_secrets where name='malachite_story_cleanup_apikey'),
            'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name='malachite_story_cleanup_apikey'),
            'x-malachite-story-cleanup', (select decrypted_secret from vault.decrypted_secrets where name='malachite_story_cleanup_hook')
          ),
          timeout_milliseconds := 20000
        );
      $job$
    );
  end if;
end;
$schedule$;

commit;
