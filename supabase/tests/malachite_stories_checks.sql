begin;

-- Alice creates a default mutual-match Story and a private media object.
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
set local role authenticated;
insert into storage.objects(bucket_id,name,owner_id)
values ('malachite-stories','10000000-0000-4000-8000-000000000001/20000000-0000-4000-8000-000000000001.jpg','10000000-0000-4000-8000-000000000001');
insert into public.malachite_stories(id,author_id,kind,media_path,audience)
values ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','image','10000000-0000-4000-8000-000000000001/20000000-0000-4000-8000-000000000001.jpg','matches');
reset role;

-- A mutual match can read the Story and its private object.
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
set local role authenticated;
do $match$
begin
  if (select count(*) from public.malachite_stories where id='20000000-0000-4000-8000-000000000001') <> 1 then raise exception 'mutual_match_cannot_read_default_story'; end if;
  if (select count(*) from storage.objects where bucket_id='malachite-stories') <> 1 then raise exception 'mutual_match_cannot_read_private_story_media'; end if;
  insert into public.malachite_story_views(story_id,viewer_id) values ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002');
  insert into public.malachite_story_reactions(story_id,user_id,emoji) values ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002','❤️');
end;
$match$;
reset role;

-- A one-sided like cannot read the default audience Story or its media.
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',true);
set local role authenticated;
do $one_sided$
begin
  if exists(select 1 from public.malachite_stories where id='20000000-0000-4000-8000-000000000001') then raise exception 'one_sided_like_read_default_story'; end if;
  if exists(select 1 from storage.objects where bucket_id='malachite-stories') then raise exception 'one_sided_like_read_story_media'; end if;
end;
$one_sided$;
reset role;

-- A blocked mutual match cannot read a default Story.
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000004',true);
set local role authenticated;
do $blocked$
begin
  if exists(select 1 from public.malachite_stories where id='20000000-0000-4000-8000-000000000001') then raise exception 'blocked_member_read_default_story'; end if;
end;
$blocked$;
reset role;

-- Alice can exclude a mutual match from the default audience.
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
set local role authenticated;
insert into public.malachite_story_audience(story_id,user_id,is_included)
values ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002',false);
reset role;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
set local role authenticated;
do $excluded$
begin
  if exists(select 1 from public.malachite_stories where id='20000000-0000-4000-8000-000000000001') then raise exception 'excluded_member_read_default_story'; end if;
end;
$excluded$;
reset role;

-- A custom audience is restricted to explicitly included recipients.
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
set local role authenticated;
insert into public.malachite_stories(id,author_id,kind,text_content,audience)
values ('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','text','Un moment partagé','custom');
insert into public.malachite_story_audience(story_id,user_id,is_included)
values ('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003',true);
reset role;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',true);
set local role authenticated;
do $custom_allowed$
begin
  if not exists(select 1 from public.malachite_stories where id='20000000-0000-4000-8000-000000000002') then raise exception 'custom_recipient_cannot_read_story'; end if;
end;
$custom_allowed$;
reset role;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
set local role authenticated;
do $custom_denied$
begin
  if exists(select 1 from public.malachite_stories where id='20000000-0000-4000-8000-000000000002') then raise exception 'non_recipient_read_custom_story'; end if;
end;
$custom_denied$;
reset role;

-- Expired Stories are never visible to an audience member or the author.
insert into public.malachite_stories(id,author_id,kind,text_content,audience,created_at,expires_at)
values ('20000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001','text','Expirée','custom',now()-interval '25 hours',now()-interval '1 hour');
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',true);
set local role authenticated;
do $expired$
begin
  if exists(select 1 from public.malachite_stories where id='20000000-0000-4000-8000-000000000003') then raise exception 'expired_story_visible'; end if;
end;
$expired$;
reset role;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
set local role authenticated;
do $expired_author$
begin
  if exists(select 1 from public.malachite_stories where id='20000000-0000-4000-8000-000000000003') then raise exception 'author_can_read_expired_story'; end if;
end;
$expired_author$;
reset role;

-- View lists are private to the author and the individual viewer.
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
set local role authenticated;
do $view_owner$
begin
  if (select count(*) from public.malachite_story_views where story_id='20000000-0000-4000-8000-000000000001') <> 1 then raise exception 'author_cannot_read_story_views'; end if;
end;
$view_owner$;
reset role;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',true);
set local role authenticated;
do $view_private$
begin
  if exists(select 1 from public.malachite_story_views where story_id='20000000-0000-4000-8000-000000000001') then raise exception 'non_viewer_can_read_other_view_records'; end if;
end;
$view_private$;
reset role;

DO $privileges$
BEGIN
  IF has_table_privilege('anon','public.malachite_stories','SELECT') THEN RAISE EXCEPTION 'anon_can_read_stories'; END IF;
  IF has_table_privilege('authenticated','public.malachite_stories','UPDATE') THEN RAISE EXCEPTION 'members_can_extend_or_change_published_stories'; END IF;
  IF NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id='malachite-stories' AND public=false AND file_size_limit=20971520) THEN RAISE EXCEPTION 'dedicated_private_story_bucket_missing'; END IF;
  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname='malachite-story-expiry-cleanup' AND schedule='*/5 * * * *') THEN RAISE EXCEPTION 'story_expiry_cleanup_not_scheduled'; END IF;
END;
$privileges$;

rollback;
