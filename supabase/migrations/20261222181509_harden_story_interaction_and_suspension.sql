-- Prevent suspended or non-audience members from recording views/reactions.
begin;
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

drop policy if exists story_views_insert_self on public.story_views;
create policy story_views_insert_self on public.story_views
for insert to authenticated
with check (
  viewer_id = (select auth.uid())
  and exists (select 1 from public.stories s where s.id = story_views.story_id and s.owner_id <> (select auth.uid()))
  and private.can_view_story(story_id)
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

drop policy if exists story_media_owner_upload on storage.objects;
create policy story_media_owner_upload on storage.objects
for insert to authenticated
with check (
  bucket_id = 'story-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and not private.is_suspended((select auth.uid()))
);
commit;
