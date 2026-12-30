-- Enforce participant-only chat media reads and prevent suspended-account messaging.
drop policy if exists "envoyer un message" on public.messages;
create policy "envoyer un message"
on public.messages
for insert
to authenticated
with check (
  de = (select auth.uid())
  and a <> (select auth.uid())
  and not private.is_blocked_with(a)
  and not private.is_suspended((select auth.uid()))
  and not private.is_suspended(a)
  and exists (
    select 1
    from public.profiles p
    where p.id = messages.a
      and not private.is_suspended(p.id)
  )
);

drop policy if exists "lire ses messages" on public.messages;
create policy "lire ses messages"
on public.messages
for select
to authenticated
using (
  (de = (select auth.uid()) or a = (select auth.uid()))
  and not private.is_blocked_with(
    case when de = (select auth.uid()) then a else de end
  )
  and not private.is_suspended((select auth.uid()))
  and not private.is_suspended(
    case when de = (select auth.uid()) then a else de end
  )
);

revoke update, delete on table public.messages from authenticated;

drop policy if exists "chat-media lire" on storage.objects;
drop policy if exists "chat-media lire message participants" on storage.objects;
create policy "chat-media lire message participants"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'chat-media'
  and not private.is_suspended((select auth.uid()))
  and exists (
    select 1
    from public.messages m
    where m.media_url = objects.name
      and (m.de = (select auth.uid()) or m.a = (select auth.uid()))
      and (storage.foldername(objects.name))[1] = m.de::text
      and (storage.foldername(objects.name))[2] = m.a::text
      and not private.is_blocked_with(
        case when m.de = (select auth.uid()) then m.a else m.de end
      )
      and not private.is_suspended(
        case when m.de = (select auth.uid()) then m.a else m.de end
      )
  )
);

drop policy if exists "chat-media envoyer" on storage.objects;
create policy "chat-media envoyer"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'chat-media'
  and (storage.foldername(name))[1] = ((select auth.uid()))::text
  and (storage.foldername(name))[2] is not null
  and not private.blocked_text((storage.foldername(name))[2])
  and not private.is_suspended((select auth.uid()))
  and exists (
    select 1
    from public.profiles p
    where p.id::text = (storage.foldername(objects.name))[2]
      and not private.is_suspended(p.id)
  )
);