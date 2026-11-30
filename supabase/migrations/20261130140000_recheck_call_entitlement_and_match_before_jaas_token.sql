create or replace function public.call_session_token_eligible(p_session_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.call_sessions s
    where s.id = p_session_id
      and p_user_id in (s.caller_id, s.callee_id)
      and s.status = 'accepted'
      and s.expires_at > now()
      and public.call_provider_is_enabled()
      and not private.is_suspended(s.caller_id)
      and not private.is_suspended(s.callee_id)
      and not exists (
        select 1
        from public.blocages b
        where (b.user_id = s.caller_id and b.cible = s.callee_id)
           or (b.user_id = s.callee_id and b.cible = s.caller_id)
      )
      and exists (
        select 1 from public.avis_match m
        where m.user_id = s.caller_id and m.autre = s.callee_id and m.ok = true
      )
      and exists (
        select 1 from public.avis_match m
        where m.user_id = s.callee_id and m.autre = s.caller_id and m.ok = true
      )
      and (
        exists (
          select 1 from public.statuts st
          where st.user_id = s.caller_id and st.premium_until > now()
        )
        or exists (
          select 1 from public.paiements pay
          where pay.user_id = s.caller_id
            and pay.offre = 'Appels'
            and pay.statut = 'valide'
            and coalesce(
              pay.entitlement_expires_at,
              pay.reviewed_at + interval '7 days',
              pay.created_at + interval '7 days'
            ) > now()
        )
      )
  )
$function$;

revoke all on function public.call_session_token_eligible(uuid, uuid) from public, anon, authenticated;
grant execute on function public.call_session_token_eligible(uuid, uuid) to service_role;
