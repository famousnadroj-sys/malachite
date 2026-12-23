-- Create Stories through a narrow, authenticated SECURITY DEFINER entry point.
-- This keeps audience columns private and makes the owner identity server-authoritative.
begin;

create or replace function public.create_story(
  p_story_id uuid,
  p_media_type text,
  p_caption text,
  p_media_path text,
  p_audience_mode text,
  p_audience_user_ids uuid[],
  p_excluded_user_ids uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_owner uuid := auth.uid();
  v_audience uuid[] := coalesce(p_audience_user_ids, '{}'::uuid[]);
  v_excluded uuid[] := coalesce(p_excluded_user_ids, '{}'::uuid[]);
begin
  if v_owner is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if private.is_suspended(v_owner) then
    raise exception 'Account is not allowed to publish Stories' using errcode = '42501';
  end if;
  if p_media_type not in ('text','image','video') then
    raise exception 'Invalid Story media type' using errcode = '22023';
  end if;
  if p_audience_mode not in ('matches','custom') then
    raise exception 'Invalid Story audience' using errcode = '22023';
  end if;
  if cardinality(v_audience) > 500 or cardinality(v_excluded) > 500 then
    raise exception 'Story audience is too large' using errcode = '22023';
  end if;
  if v_owner = any(v_audience) or v_owner = any(v_excluded) then
    raise exception 'Story owner cannot be in the audience list' using errcode = '22023';
  end if;
  if p_media_type = 'text' then
    if p_media_path is not null or char_length(btrim(coalesce(p_caption,''))) = 0 then
      raise exception 'Text Stories need text and cannot include a media path' using errcode = '22023';
    end if;
  else
    if p_media_path is null or char_length(p_media_path) not between 1 and 500
       or (storage.foldername(p_media_path))[1] <> v_owner::text then
      raise exception 'Story media path does not belong to the signed-in member' using errcode = '42501';
    end if;
  end if;
  if char_length(coalesce(p_caption,'')) > 400 then
    raise exception 'Story caption is too long' using errcode = '22023';
  end if;
  if p_audience_mode = 'custom' then
    if cardinality(v_audience) = 0 or cardinality(v_excluded) > 0 then
      raise exception 'Choose at least one mutual Match for a custom Story audience' using errcode = '22023';
    end if;
    if exists (
      select 1 from unnest(v_audience) as candidate(user_id)
      where not public.est_match(candidate.user_id)
         or public.is_blocked_with(candidate.user_id)
         or private.is_suspended(candidate.user_id)
    ) then
      raise exception 'Story audience contains an unavailable member' using errcode = '42501';
    end if;
  else
    if cardinality(v_audience) > 0 then
      raise exception 'Default Match audience cannot include a custom allow-list' using errcode = '22023';
    end if;
    if exists (
      select 1 from unnest(v_excluded) as candidate(user_id)
      where not public.est_match(candidate.user_id)
         or public.is_blocked_with(candidate.user_id)
         or private.is_suspended(candidate.user_id)
    ) then
      raise exception 'Story exclusions contain an unavailable member' using errcode = '42501';
    end if;
  end if;

  insert into public.stories (
    id, owner_id, media_type, caption, media_path,
    audience_mode, audience_user_ids, excluded_user_ids
  ) values (
    coalesce(p_story_id, gen_random_uuid()), v_owner, p_media_type,
    coalesce(p_caption,''), p_media_path, p_audience_mode, v_audience, v_excluded
  );

  return coalesce(p_story_id, (select s.id from public.stories s where s.owner_id = v_owner order by s.created_at desc limit 1));
end;
$function$;

revoke all on function public.create_story(uuid,text,text,text,text,uuid[],uuid[]) from public, anon;
grant execute on function public.create_story(uuid,text,text,text,text,uuid[],uuid[]) to authenticated;

commit;
