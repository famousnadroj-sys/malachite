-- MALACHITE Stories: private, expiring stories with match-default and custom audiences.
-- Prepare and validate in staging first. Never apply this migration to production without owner approval.
begin;

create table if not exists public.malachite_stories (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('text','image','video')),
  text_content text,
  media_path text,
  audience text not null default 'matches' check (audience in ('matches','custom')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  constraint malachite_stories_text_length check (text_content is null or char_length(text_content) <= 500),
  constraint malachite_stories_content_shape check (
    (kind = 'text' and media_path is null and nullif(btrim(text_content), '') is not null)
    or (kind in ('image','video') and media_path is not null and media_path like author_id::text || '/%')
  ),
  constraint malachite_stories_expiry_window check (
    expires_at > created_at and expires_at <= created_at + interval '24 hours'
  )
);

create table if not exists public.malachite_story_audience (
  story_id uuid not null references public.malachite_stories(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  is_included boolean not null,
  created_at timestamptz not null default now(),
  primary key (story_id, user_id)
);

create table if not exists public.malachite_story_views (
  story_id uuid not null references public.malachite_stories(id) on delete cascade,
  viewer_id uuid not null references auth.users(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (story_id, viewer_id)
);

create table if not exists public.malachite_story_reactions (
  story_id uuid not null references public.malachite_stories(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  emoji text not null check (emoji in ('❤️','😍','😂','🔥','👏','😮')),
  created_at timestamptz not null default now(),
  primary key (story_id, user_id)
);

create index if not exists malachite_stories_author_expiry_idx
  on public.malachite_stories(author_id, expires_at desc);
create index if not exists malachite_stories_expiry_idx
  on public.malachite_stories(expires_at);
create index if not exists malachite_story_audience_user_idx
  on public.malachite_story_audience(user_id, story_id);
create index if not exists malachite_story_views_story_idx
  on public.malachite_story_views(story_id, viewed_at desc);

alter table public.malachite_stories enable row level security;
alter table public.malachite_story_audience enable row level security;
alter table public.malachite_story_views enable row level security;
alter table public.malachite_story_reactions enable row level security;

revoke all on table public.malachite_stories from public, anon, authenticated;
revoke all on table public.malachite_story_audience from public, anon, authenticated;
revoke all on table public.malachite_story_views from public, anon, authenticated;
revoke all on table public.malachite_story_reactions from public, anon, authenticated;
grant select, insert, delete on table public.malachite_stories to authenticated;
grant select, insert, delete on table public.malachite_story_audience to authenticated;
grant select, insert on table public.malachite_story_views to authenticated;
grant select, insert, update, delete on table public.malachite_story_reactions to authenticated;
grant all on table public.malachite_stories, public.malachite_story_audience, public.malachite_story_views, public.malachite_story_reactions to service_role;

create or replace function private.can_view_malachite_story(p_story_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select auth.uid() is not null and exists (
    select 1
    from public.malachite_stories s
    where s.id = p_story_id
      and s.author_id <> auth.uid()
      and s.expires_at > now()
      and not private.is_blocked_with(s.author_id)
      and not private.is_suspended(s.author_id)
      and not private.is_suspended(auth.uid())
      and (
        (
          s.audience = 'matches'
          and exists (
            select 1 from public.avis_match a
            where a.user_id = auth.uid() and a.autre = s.author_id and a.ok is true
          )
          and exists (
            select 1 from public.avis_match a
            where a.user_id = s.author_id and a.autre = auth.uid() and a.ok is true
          )
          and not exists (
            select 1 from public.malachite_story_audience x
            where x.story_id = s.id and x.user_id = auth.uid() and x.is_included is false
          )
        )
        or (
          s.audience = 'custom'
          and exists (
            select 1 from public.malachite_story_audience x
            where x.story_id = s.id and x.user_id = auth.uid() and x.is_included is true
          )
        )
      )
  );
$function$;
revoke all on function private.can_view_malachite_story(uuid) from public, anon;
grant execute on function private.can_view_malachite_story(uuid) to authenticated;

create policy "malachite stories visible to author or selected audience"
on public.malachite_stories for select to authenticated
using ((author_id = (select auth.uid()) and expires_at > now()) or private.can_view_malachite_story(id));

create policy "malachite members create own stories"
on public.malachite_stories for insert to authenticated
with check (
  author_id = (select auth.uid())
  and not private.is_suspended((select auth.uid()))
  and expires_at > now()
  and expires_at <= now() + interval '24 hours'
  and (text_content is null or char_length(text_content) <= 500)
  and (
    (kind = 'text' and media_path is null and nullif(btrim(text_content), '') is not null)
    or (kind in ('image','video') and media_path like author_id::text || '/%')
  )
);

create policy "malachite authors delete own stories"
on public.malachite_stories for delete to authenticated
using (author_id = (select auth.uid()));

create policy "malachite audience visible only to author or target"
on public.malachite_story_audience for select to authenticated
using (
  user_id = (select auth.uid())
  or exists (select 1 from public.malachite_stories s where s.id = story_id and s.author_id = (select auth.uid()))
);

create policy "malachite authors define story audience"
on public.malachite_story_audience for insert to authenticated
with check (
  user_id <> (select auth.uid())
  and not private.is_blocked_with(user_id)
  and not private.is_suspended(user_id)
  and exists (
    select 1 from public.malachite_stories s
    where s.id = story_id and s.author_id = (select auth.uid())
      and ((s.audience = 'custom' and is_included is true)
        or (s.audience = 'matches' and is_included is false))
  )
);

create policy "malachite authors remove story audience entries"
on public.malachite_story_audience for delete to authenticated
using (exists (select 1 from public.malachite_stories s where s.id = story_id and s.author_id = (select auth.uid())));

create policy "malachite story views visible to viewer or author"
on public.malachite_story_views for select to authenticated
using (
  viewer_id = (select auth.uid())
  or exists (select 1 from public.malachite_stories s where s.id = story_id and s.author_id = (select auth.uid()))
);

create policy "malachite members record eligible story views"
on public.malachite_story_views for insert to authenticated
with check (viewer_id = (select auth.uid()) and private.can_view_malachite_story(story_id));

create policy "malachite story reactions visible to reactor or author"
on public.malachite_story_reactions for select to authenticated
using (
  user_id = (select auth.uid())
  or exists (select 1 from public.malachite_stories s where s.id = story_id and s.author_id = (select auth.uid()))
);

create policy "malachite members react to eligible stories"
on public.malachite_story_reactions for insert to authenticated
with check (user_id = (select auth.uid()) and private.can_view_malachite_story(story_id));

create policy "malachite members update own story reaction"
on public.malachite_story_reactions for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()) and private.can_view_malachite_story(story_id));

create policy "malachite members remove own story reaction"
on public.malachite_story_reactions for delete to authenticated
using (user_id = (select auth.uid()));

-- A dedicated private bucket. Never reuse public campaign or legacy chat buckets.
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values (
  'malachite-stories', 'malachite-stories', false, 20971520,
  array['image/jpeg','image/png','image/webp','video/mp4','video/webm']::text[]
)
on conflict (id) do update set
  public = false,
  file_size_limit = 20971520,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "malachite members upload story media to own folder"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'malachite-stories'
  and split_part(name, '/', 1) = (select auth.uid())::text
  and cardinality(string_to_array(name, '/')) = 2
);

create policy "malachite story media read only by eligible audience"
on storage.objects for select to authenticated
using (
  bucket_id = 'malachite-stories'
  and exists (
    select 1 from public.malachite_stories s
    where s.media_path = storage.objects.name
      and s.expires_at > now()
      and (s.author_id = (select auth.uid()) or private.can_view_malachite_story(s.id))
  )
);

create policy "malachite authors delete own story media"
on storage.objects for delete to authenticated
using (
  bucket_id = 'malachite-stories'
  and exists (
    select 1 from public.malachite_stories s
    where s.media_path = storage.objects.name and s.author_id = (select auth.uid())
  )
);

-- Expired rows and their related metadata are removed by a privileged Edge Function.
-- The Vault secret and Edge Function secret must be configured before cleanup can run.
do $schedule$
declare existing_job record;
begin
  for existing_job in select jobid from cron.job where jobname = 'malachite-story-expiry-cleanup' loop
    perform cron.unschedule(existing_job.jobid);
  end loop;
  perform cron.schedule(
    'malachite-story-expiry-cleanup',
    '*/5 * * * *',
    $command$
      select net.http_post(
        url := (select decrypted_secret from vault.decrypted_secrets where name = 'malachite_story_cleanup_url' limit 1) || '/functions/v1/malachite-story-cleanup',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'x-malachite-story-cleanup',
          (select decrypted_secret from vault.decrypted_secrets where name = 'malachite_story_cleanup_hook' limit 1)
        ),
        body := '{}'::jsonb
      )
      where exists (select 1 from vault.decrypted_secrets where name = 'malachite_story_cleanup_hook')
        and exists (select 1 from vault.decrypted_secrets where name = 'malachite_story_cleanup_url');
    $command$
  );
end;
$schedule$;

commit;
