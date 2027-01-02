-- Suspended members must not mutate group membership or read receipts.
-- These RPCs are SECURITY DEFINER and therefore enforce suspension explicitly.
create or replace function public.leave_chat_group(p_group_id uuid)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_owner uuid;
  v_next uuid;
begin
  if v_uid is null then raise exception 'authentication_required'; end if;
  if private.is_suspended(v_uid) then raise exception 'account_suspended'; end if;

  select owner_id into v_owner
  from public.chat_groups
  where id = p_group_id and archived_at is null
  for update;
  if not found then raise exception 'group_not_found'; end if;

  if not exists (
    select 1 from public.chat_group_members
    where group_id = p_group_id and user_id = v_uid and status = 'active'
  ) then
    raise exception 'group_membership_required';
  end if;

  if v_owner = v_uid then
    select user_id into v_next
    from public.chat_group_members
    where group_id = p_group_id and status = 'active' and user_id <> v_uid
    order by case role when 'admin' then 0 else 1 end, joined_at asc
    limit 1;

    if v_next is null then
      update public.chat_groups set archived_at = now(), updated_at = now()
      where id = p_group_id;
      update public.chat_group_members set status = 'declined', left_at = now()
      where group_id = p_group_id and status = 'pending';
    else
      update public.chat_groups set owner_id = v_next, updated_at = now()
      where id = p_group_id;
      update public.chat_group_members set role = 'member'
      where group_id = p_group_id and user_id = v_uid;
      update public.chat_group_members set role = 'owner'
      where group_id = p_group_id and user_id = v_next;
    end if;
  end if;

  update public.chat_group_members set status = 'left', left_at = now()
  where group_id = p_group_id and user_id = v_uid and status = 'active';
  return true;
end;
$function$;

create or replace function public.mark_chat_group_messages_read(
  p_group_id uuid,
  p_through_message_id bigint
)
returns integer
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_count integer;
begin
  if v_uid is null then raise exception 'authentication_required'; end if;
  if private.is_suspended(v_uid) then raise exception 'account_suspended'; end if;

  if not exists (
    select 1 from public.chat_group_members
    where group_id = p_group_id and user_id = v_uid and status = 'active'
  ) then
    raise exception 'group_membership_required';
  end if;

  update public.chat_group_message_receipts r
  set read_at = coalesce(r.read_at, now())
  from public.chat_group_messages gm
  where r.message_id = gm.id
    and gm.group_id = p_group_id
    and gm.id <= p_through_message_id
    and r.user_id = v_uid
    and r.read_at is null;

  get diagnostics v_count = row_count;
  return v_count;
end;
$function$;

create or replace function public.remove_chat_group_member(
  p_group_id uuid,
  p_user_id uuid
)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_actor_role text;
  v_target_role text;
begin
  if v_uid is null then raise exception 'authentication_required'; end if;
  if private.is_suspended(v_uid) then raise exception 'account_suspended'; end if;

  select role into v_actor_role
  from public.chat_group_members
  where group_id = p_group_id and user_id = v_uid and status = 'active';

  select role into v_target_role
  from public.chat_group_members
  where group_id = p_group_id and user_id = p_user_id and status = 'active';

  if coalesce(v_actor_role not in ('owner', 'admin'), true)
     or v_target_role is null
     or p_user_id = v_uid
     or v_target_role = 'owner'
     or (v_actor_role = 'admin' and v_target_role = 'admin') then
    raise exception 'group_member_removal_not_allowed';
  end if;

  update public.chat_group_members
  set status = 'removed', left_at = now()
  where group_id = p_group_id and user_id = p_user_id and status = 'active';
  return true;
end;
$function$;
