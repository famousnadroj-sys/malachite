begin;

-- Alice creates a default mutual-match Story and a private media object.
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
set local role authenticated;
insert into storage.objects(bucket_id,name,owner_id)
values ('story-media','10000000-0000-4000-8000-000000000001/20000000-0000-4000-8000-000000000001.jpg','10000000-0000-4000-8000-000000000001');
insert into public.stories(id,owner_id,media_type,media_path,audience_mode)
values ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','image','10000000-0000-4000-8000-000000000001/20000000-0000-4000-8000-000000000001.jpg','matches');
reset role;

-- A mutual match can read the Story and its private media, and can record a view/reaction.
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
set local role authenticated;
do $match$
begin
  if (select count(*) from public.stories where id='20000000-0000-4000-8000-000000000001') <> 1 then raise exception 'mutual_match_cannot_read_default_story'; end if;
  if (select count(*) from storage.objects where bucket_id='story-media') <> 1 then raise exception 'mutual_match_cannot_read_private_story_media'; end if;
end;
$match$;
insert into public.story_views(story_id,viewer_id) values ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002');
insert into public.story_reactions(story_id,reactor_id,emoji) values ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002','❤️');
reset role;

-- A one-sided like cannot read the Story/media or create view/reaction records.
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',true);
set local role authenticated;
do $one_sided$
begin
  if exists(select 1 from public.stories where id='20000000-0000-4000-8000-000000000001') then raise exception 'one_sided_like_read_default_story'; end if;
  if exists(select 1 from storage.objects where bucket_id='story-media') then raise exception 'one_sided_like_read_story_media'; end if;
  begin
    insert into public.story_views(story_id,viewer_id) values ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000003');
    raise exception 'one_sided_like_recorded_view';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.story_reactions(story_id,reactor_id,emoji) values ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000003','🔥');
    raise exception 'one_sided_like_recorded_reaction';
  exception when insufficient_privilege then null;
  end;
end;
$one_sided$;
reset role;

-- A blocked mutual match cannot read a default Story.
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000004',true);
set local role authenticated;
do $blocked$
begin
  if exists(select 1 from public.stories where id='20000000-0000-4000-8000-000000000001') then raise exception 'blocked_member_read_default_story'; end if;
end;
$blocked$;
reset role;

-- A suspended mutual match cannot read or interact with a Story.
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000005',true);
set local role authenticated;
do $suspended$
begin
  if exists(select 1 from public.stories where id='20000000-0000-4000-8000-000000000001') then raise exception 'suspended_member_read_default_story'; end if;
  begin
    insert into public.story_views(story_id,viewer_id) values ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000005');
    raise exception 'suspended_member_recorded_view';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.story_reactions(story_id,reactor_id,emoji) values ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000005','👏');
    raise exception 'suspended_member_recorded_reaction';
  exception when insufficient_privilege then null;
  end;
end;
$suspended$;
reset role;

-- The author can exclude a mutual match from the default audience.
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
set local role authenticated;
insert into public.stories(id,owner_id,media_type,caption,audience_mode,excluded_user_ids)
values ('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','text','Exclusion','matches',array['10000000-0000-4000-8000-000000000002']::uuid[]);
reset role;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
set local role authenticated;
do $excluded$
begin
  if exists(select 1 from public.stories where id='20000000-0000-4000-8000-000000000002') then raise exception 'excluded_member_read_default_story'; end if;
end;
$excluded$;
reset role;

-- A custom audience is restricted to an explicitly included mutual match.
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
set local role authenticated;
insert into public.stories(id,owner_id,media_type,caption,audience_mode,audience_user_ids)
values ('20000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001','text','Un moment partagé','custom',array['10000000-0000-4000-8000-000000000002']::uuid[]);
reset role;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
set local role authenticated;
do $custom_allowed$
begin
  if not exists(select 1 from public.stories where id='20000000-0000-4000-8000-000000000003') then raise exception 'custom_recipient_cannot_read_story'; end if;
end;
$custom_allowed$;
reset role;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',true);
set local role authenticated;
do $custom_denied$
begin
  if exists(select 1 from public.stories where id='20000000-0000-4000-8000-000000000003') then raise exception 'non_recipient_read_custom_story'; end if;
end;
$custom_denied$;
reset role;

-- Expired Stories are not visible, including to their author.
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
insert into public.stories(id,owner_id,media_type,caption,audience_mode,created_at,expires_at)
values ('20000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000001','text','Expirée','matches',now()-interval '25 hours',now()-interval '1 hour');
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
set local role authenticated;
do $expired$
begin
  if exists(select 1 from public.stories where id='20000000-0000-4000-8000-000000000004') then raise exception 'expired_story_visible'; end if;
end;
$expired$;
reset role;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
set local role authenticated;
do $expired_author$
begin
  if exists(select 1 from public.stories where id='20000000-0000-4000-8000-000000000004') then raise exception 'author_can_read_expired_story'; end if;
end;
$expired_author$;
reset role;

-- View lists are private to the author and the individual viewer.
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
set local role authenticated;
do $view_owner$
begin
  if (select count(*) from public.story_views where story_id='20000000-0000-4000-8000-000000000001') <> 1 then raise exception 'author_cannot_read_story_views'; end if;
  if (select count(*) from public.story_reactions where story_id='20000000-0000-4000-8000-000000000001') <> 1 then raise exception 'author_cannot_read_story_reactions'; end if;
end;
$view_owner$;
reset role;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',true);
set local role authenticated;
do $view_private$
begin
  if exists(select 1 from public.story_views where story_id='20000000-0000-4000-8000-000000000001') then raise exception 'non_viewer_can_read_other_view_records'; end if;
  if exists(select 1 from public.story_reactions where story_id='20000000-0000-4000-8000-000000000001') then raise exception 'non_reactor_can_read_other_reaction_records'; end if;
end;
$view_private$;
reset role;

-- Audience arrays are not readable through the authenticated API.
do $audience_columns$
begin
  if has_column_privilege('authenticated','public.stories','audience_user_ids','SELECT') then raise exception 'members_can_read_story_audience_ids'; end if;
  if has_column_privilege('authenticated','public.stories','excluded_user_ids','SELECT') then raise exception 'members_can_read_story_exclusion_ids'; end if;
  if has_table_privilege('anon','public.stories','SELECT') then raise exception 'anon_can_read_stories'; end if;
  if has_table_privilege('authenticated','public.stories','UPDATE') then raise exception 'members_can_extend_or_change_published_stories'; end if;
  if not exists (select 1 from storage.buckets where id='story-media' and public=false and file_size_limit=20971520) then raise exception 'dedicated_private_story_bucket_missing'; end if;
  if not exists (select 1 from cron.job where jobname='malachite-story-expiry-cleanup' and schedule='*/5 * * * *') then raise exception 'story_expiry_cleanup_not_scheduled'; end if;
end;
$audience_columns$;

rollback;
