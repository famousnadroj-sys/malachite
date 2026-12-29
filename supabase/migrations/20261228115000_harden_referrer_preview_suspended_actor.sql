-- Keep the public referral preview usable before sign-in, but fail closed
-- for suspended referrers and suspended actors. The only returned fields are
-- the first name and username of a non-private, non-suspended profile.
create or replace function public.get_malachite_referrer_preview(p_referrer_id uuid)
returns table(prenom text, username text)
language sql
stable
security definer
set search_path to ''
as $function$
  select p.prenom, p.username
  from public.profiles p
  where p.id = p_referrer_id
    and coalesce(p.profile_private, false) = false
    and not private.is_suspended(p.id)
    and (
      auth.uid() is null
      or (
        not private.is_suspended(auth.uid())
        and not private.is_blocked_with(p.id)
      )
    )
  limit 1
$function$;

-- Anonymous execution is intentional: referral previews are shown before
-- account creation. Keep the exposed function's scope explicitly limited.
revoke all on function public.get_malachite_referrer_preview(uuid) from public;
grant execute on function public.get_malachite_referrer_preview(uuid) to anon, authenticated;
