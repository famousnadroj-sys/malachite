-- Keep audience arrays writable only for Story creation but never readable by ordinary members.
begin;
revoke select (audience_user_ids, excluded_user_ids) on public.stories from authenticated;
grant select (id, owner_id, media_type, media_path, caption, audience_mode, created_at, expires_at)
  on public.stories to authenticated;
commit;
