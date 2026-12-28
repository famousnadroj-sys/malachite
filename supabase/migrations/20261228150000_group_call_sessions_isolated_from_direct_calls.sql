-- Isolated group-call lifecycle. This is intentionally separate from call_sessions.
create table if not exists public.chat_group_call_sessions (
 id uuid primary key default gen_random_uuid(),
 group_id uuid not null references public.chat_groups(id) on delete cascade,
 creator_id uuid not null references public.profiles(id) on delete cascade,
 room text not null unique,
 mode text not null check (mode in ('audio','video')),
 status text not null default 'active' check (status in ('active','ended','expired')),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '60 minutes'),
 ended_at timestamptz,
 constraint chat_group_call_room_format check (room ~ '^Malachite-Group-[a-f0-9]{32}$'),
 constraint chat_group_call_expiry check (expires_at > created_at and expires_at <= created_at + interval '61 minutes')
);
create unique index if not exists chat_group_call_one_active_per_group
 on public.chat_group_call_sessions(group_id) where status='active';
create index if not exists chat_group_call_active_expiry
 on public.chat_group_call_sessions(expires_at) where status='active';

create table if not exists public.chat_group_call_participants (
 session_id uuid not null references public.chat_group_call_sessions(id) on delete cascade,
 group_id uuid not null references public.chat_groups(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 status text not null check (status in ('invited','joined','left','declined')),
 invited_at timestamptz not null default now(),
 joined_at timestamptz,
 left_at timestamptz,
 primary key(session_id,user_id)
);
create index if not exists chat_group_call_participants_user
 on public.chat_group_call_participants(user_id,status,session_id);

alter table public.chat_group_call_sessions enable row level security;
alter table public.chat_group_call_participants enable row level security;
revoke all on table public.chat_group_call_sessions,public.chat_group_call_participants from public,anon,authenticated;
grant select on table public.chat_group_call_sessions,public.chat_group_call_participants to authenticated;

drop policy if exists chat_group_call_sessions_read_member on public.chat_group_call_sessions;
create policy chat_group_call_sessions_read_member on public.chat_group_call_sessions
 for select to authenticated using (
  exists(select 1 from public.chat_group_members m
   where m.group_id=chat_group_call_sessions.group_id and m.user_id=(select auth.uid())
    and m.status='active' and not private.is_suspended((select auth.uid())))
 );
drop policy if exists chat_group_call_participants_read_member on public.chat_group_call_participants;
create policy chat_group_call_participants_read_member on public.chat_group_call_participants
 for select to authenticated using (
  exists(select 1 from public.chat_group_members m
   where m.group_id=chat_group_call_participants.group_id and m.user_id=(select auth.uid())
    and m.status='active' and not private.is_suspended((select auth.uid())))
 );

create or replace function public.start_chat_group_call(p_group_id uuid,p_mode text)
returns uuid language plpgsql security definer set search_path=''
as $function$
declare
 v_uid uuid:=auth.uid(); v_id uuid:=gen_random_uuid(); v_room text;
begin
 if v_uid is null then raise exception 'authentication_required'; end if;
 if private.is_suspended(v_uid) then raise exception 'account_suspended'; end if;
 if p_group_id is null or p_mode not in ('audio','video') then raise exception 'invalid_group_call'; end if;
 if not private.is_active_chat_group_member(p_group_id,v_uid) then raise exception 'group_membership_required'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_group_id::text,0));
 if exists(select 1 from public.chat_group_call_sessions s where s.group_id=p_group_id and s.status='active' and s.expires_at>clock_timestamp()) then
  raise exception 'group_call_already_active';
 end if;
 update public.chat_group_call_sessions set status='expired',ended_at=clock_timestamp()
  where group_id=p_group_id and status='active' and expires_at<=clock_timestamp();
 v_room:='Malachite-Group-'||replace(v_id::text,'-','');
 insert into public.chat_group_call_sessions(id,group_id,creator_id,room,mode,status,expires_at)
 values(v_id,p_group_id,v_uid,v_room,p_mode,'active',clock_timestamp()+interval '60 minutes');
 insert into public.chat_group_call_participants(session_id,group_id,user_id,status,joined_at)
 values(v_id,p_group_id,v_uid,'joined',clock_timestamp());
 insert into public.chat_group_call_participants(session_id,group_id,user_id,status)
 select v_id,p_group_id,m.user_id,'invited'
 from public.chat_group_members m
 where m.group_id=p_group_id and m.status='active' and m.user_id<>v_uid
  and not private.is_suspended(m.user_id);
 return v_id;
end;
$function$;

create or replace function public.join_chat_group_call(p_session_id uuid)
returns boolean language plpgsql security definer set search_path=''
as $function$
declare v_uid uuid:=auth.uid(); v_session public.chat_group_call_sessions;
begin
 if v_uid is null then raise exception 'authentication_required'; end if;
 if private.is_suspended(v_uid) then raise exception 'account_suspended'; end if;
 select * into v_session from public.chat_group_call_sessions where id=p_session_id for update;
 if not found or v_session.status<>'active' or v_session.expires_at<=clock_timestamp() then raise exception 'group_call_not_active'; end if;
 if not private.is_active_chat_group_member(v_session.group_id,v_uid) then raise exception 'group_membership_required'; end if;
 insert into public.chat_group_call_participants(session_id,group_id,user_id,status,joined_at,left_at)
 values(p_session_id,v_session.group_id,v_uid,'joined',clock_timestamp(),null)
 on conflict(session_id,user_id) do update set status='joined',joined_at=clock_timestamp(),left_at=null;
 return true;
end;
$function$;

create or replace function public.leave_chat_group_call(p_session_id uuid)
returns boolean language plpgsql security definer set search_path=''
as $function$
declare v_uid uuid:=auth.uid();
begin
 if v_uid is null then raise exception 'authentication_required'; end if;
 if private.is_suspended(v_uid) then raise exception 'account_suspended'; end if;
 update public.chat_group_call_participants p set status='left',left_at=clock_timestamp()
 from public.chat_group_call_sessions s
 where p.session_id=p_session_id and p.user_id=v_uid and p.session_id=s.id
  and s.status='active' and p.status='joined';
 return found;
end;
$function$;

create or replace function public.end_chat_group_call(p_session_id uuid)
returns boolean language plpgsql security definer set search_path=''
as $function$
declare v_uid uuid:=auth.uid(); v_session public.chat_group_call_sessions;
begin
 if v_uid is null then raise exception 'authentication_required'; end if;
 if private.is_suspended(v_uid) then raise exception 'account_suspended'; end if;
 select * into v_session from public.chat_group_call_sessions where id=p_session_id for update;
 if not found then return false; end if;
 if v_session.creator_id<>v_uid then raise exception 'group_call_owner_required'; end if;
 update public.chat_group_call_sessions set status='ended',ended_at=clock_timestamp()
  where id=p_session_id and status='active';
 update public.chat_group_call_participants set status='left',left_at=clock_timestamp()
  where session_id=p_session_id and status='joined';
 return true;
end;
$function$;

create or replace function public.group_call_token_eligible(p_session_id uuid,p_user_id uuid)
returns boolean language sql security definer set search_path=''
as $function$
 select exists(
  select 1 from public.chat_group_call_sessions s
  join public.chat_group_call_participants p on p.session_id=s.id and p.user_id=p_user_id
  join public.chat_group_members m on m.group_id=s.group_id and m.user_id=p_user_id and m.status='active'
  where s.id=p_session_id and s.status='active' and s.expires_at>clock_timestamp()
   and p.status='joined' and p.group_id=s.group_id and not private.is_suspended(p_user_id)
 )
$function$;

revoke all on function public.start_chat_group_call(uuid,text) from public,anon;
revoke all on function public.join_chat_group_call(uuid) from public,anon;
revoke all on function public.leave_chat_group_call(uuid) from public,anon;
revoke all on function public.end_chat_group_call(uuid) from public,anon;
revoke all on function public.group_call_token_eligible(uuid,uuid) from public,anon,authenticated;
grant execute on function public.start_chat_group_call(uuid,text) to authenticated;
grant execute on function public.join_chat_group_call(uuid) to authenticated;
grant execute on function public.leave_chat_group_call(uuid) to authenticated;
grant execute on function public.end_chat_group_call(uuid) to authenticated;
grant execute on function public.group_call_token_eligible(uuid,uuid) to service_role;

do $publication$
begin
 if exists(select 1 from pg_publication where pubname='supabase_realtime') then
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='chat_group_call_sessions') then
   alter publication supabase_realtime add table public.chat_group_call_sessions;
  end if;
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='chat_group_call_participants') then
   alter publication supabase_realtime add table public.chat_group_call_participants;
  end if;
 end if;
end;
$publication$;
