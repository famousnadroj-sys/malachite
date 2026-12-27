-- Public Business discovery and interactions require an approved verification state.
-- Owners keep access to their own workspace while pending review.
create or replace function private.business_is_publicly_verified(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.business_accounts b
    where b.id = p_business_id
      and b.account_status = 'active'
      and b.verification_status = 'verified'
      and b.subscription_status = 'active'
      and b.subscription_ends_at > pg_catalog.now()
      and not private.is_suspended(b.owner_id)
  );
$function$;
revoke all on function private.business_is_publicly_verified(uuid) from public, anon, authenticated;
grant execute on function private.business_is_publicly_verified(uuid) to anon, authenticated, service_role;

drop policy if exists business_accounts_anon_active on public.business_accounts;
create policy business_accounts_anon_active on public.business_accounts
for select to anon using (private.business_is_publicly_verified(id));

drop policy if exists business_accounts_authenticated_active_or_owner on public.business_accounts;
create policy business_accounts_authenticated_active_or_owner on public.business_accounts
for select to authenticated
using (
  owner_id = (select auth.uid())
  or (private.business_is_publicly_verified(id) and not private.is_blocked_with(owner_id))
);

drop policy if exists business_profiles_anon_active on public.business_profiles;
create policy business_profiles_anon_active on public.business_profiles
for select to anon using (private.business_is_publicly_verified(business_id));

drop policy if exists business_profiles_authenticated_active_or_owner on public.business_profiles;
create policy business_profiles_authenticated_active_or_owner on public.business_profiles
for select to authenticated
using (
  exists (
    select 1 from public.business_accounts b
    where b.id = business_profiles.business_id
      and (
        b.owner_id = (select auth.uid())
        or (private.business_is_publicly_verified(b.id) and not private.is_blocked_with(b.owner_id))
      )
  )
);

drop policy if exists business_catalog_anon_active on public.business_catalog_items;
create policy business_catalog_anon_active on public.business_catalog_items
for select to anon
using (is_available and private.business_is_publicly_verified(business_id));

drop policy if exists business_catalog_authenticated_read on public.business_catalog_items;
create policy business_catalog_authenticated_read on public.business_catalog_items
for select to authenticated
using (
  exists (
    select 1 from public.business_accounts b
    where b.id = business_catalog_items.business_id
      and (
        b.owner_id = (select auth.uid())
        or (
          business_catalog_items.is_available
          and private.business_is_publicly_verified(b.id)
          and not private.is_blocked_with(b.owner_id)
        )
      )
  )
);

drop policy if exists business_posts_anon_published on public.business_posts;
create policy business_posts_anon_published on public.business_posts
for select to anon
using (status = 'published' and private.business_is_publicly_verified(business_id));

drop policy if exists business_posts_authenticated_published_or_owner on public.business_posts;
create policy business_posts_authenticated_published_or_owner on public.business_posts
for select to authenticated
using (
  exists (
    select 1 from public.business_accounts b
    where b.id = business_posts.business_id
      and (
        b.owner_id = (select auth.uid())
        or (
          business_posts.status = 'published'
          and private.business_is_publicly_verified(b.id)
          and not private.is_blocked_with(b.owner_id)
        )
      )
  )
);

drop policy if exists business_stories_anon_active on public.business_stories;
create policy business_stories_anon_active on public.business_stories
for select to anon
using (expires_at > pg_catalog.now() and private.business_is_publicly_verified(business_id));

drop policy if exists business_stories_authenticated_active_or_owner on public.business_stories;
create policy business_stories_authenticated_active_or_owner on public.business_stories
for select to authenticated
using (
  expires_at > pg_catalog.now()
  and exists (
    select 1 from public.business_accounts b
    where b.id = business_stories.business_id
      and (
        b.owner_id = (select auth.uid())
        or (private.business_is_publicly_verified(b.id) and not private.is_blocked_with(b.owner_id))
      )
  )
);

drop policy if exists "business comments insert authenticated" on public.business_post_comments;
create policy "business comments insert authenticated" on public.business_post_comments
for insert to authenticated
with check (
  author_id = (select auth.uid())
  and not private.is_suspended((select auth.uid()))
  and exists (
    select 1
    from public.business_posts p
    join public.business_accounts b on b.id = p.business_id
    where p.id = business_post_comments.post_id
      and p.status = 'published'
      and private.business_is_publicly_verified(b.id)
      and not private.is_suspended(b.owner_id)
      and not private.is_blocked_with(b.owner_id)
  )
);

drop policy if exists "business comments read published" on public.business_post_comments;
create policy "business comments read published" on public.business_post_comments
for select to authenticated
using (
  exists (
    select 1
    from public.business_posts p
    join public.business_accounts b on b.id = p.business_id
    where p.id = business_post_comments.post_id
      and (
        (p.status = 'published' and private.business_is_publicly_verified(b.id))
        or b.owner_id = (select auth.uid())
      )
  )
);

drop policy if exists "business reactions insert own" on public.business_post_reactions;
create policy "business reactions insert own" on public.business_post_reactions
for insert to authenticated
with check (
  user_id = (select auth.uid())
  and not private.is_suspended((select auth.uid()))
  and exists (
    select 1
    from public.business_posts p
    join public.business_accounts b on b.id = p.business_id
    where p.id = business_post_reactions.post_id
      and p.status = 'published'
      and private.business_is_publicly_verified(b.id)
      and not private.is_blocked_with(b.owner_id)
  )
);

drop policy if exists "business reactions read published" on public.business_post_reactions;
create policy "business reactions read published" on public.business_post_reactions
for select to authenticated
using (
  exists (
    select 1
    from public.business_posts p
    join public.business_accounts b on b.id = p.business_id
    where p.id = business_post_reactions.post_id
      and (
        (p.status = 'published' and private.business_is_publicly_verified(b.id))
        or b.owner_id = (select auth.uid())
      )
  )
);

drop policy if exists business_post_reactions_anon_published on public.business_post_reactions;
create policy business_post_reactions_anon_published on public.business_post_reactions
for select to anon
using (
  exists (
    select 1
    from public.business_posts p
    join public.business_accounts b on b.id = p.business_id
    where p.id = business_post_reactions.post_id
      and p.status = 'published'
      and private.business_is_publicly_verified(b.id)
  )
);

drop policy if exists "business follows insert own" on public.business_follows;
create policy "business follows insert own" on public.business_follows
for insert to authenticated
with check (
  follower_id = (select auth.uid())
  and not exists (
    select 1 from public.business_accounts b
    where b.id = business_follows.business_id and b.owner_id = (select auth.uid())
  )
  and exists (
    select 1 from public.business_accounts b
    where b.id = business_follows.business_id
      and private.business_is_publicly_verified(b.id)
      and not private.is_blocked_with(b.owner_id)
  )
  and not private.is_suspended((select auth.uid()))
);

drop policy if exists "business customers start conversation" on public.business_conversations;
create policy "business customers start conversation" on public.business_conversations
for insert to authenticated
with check (
  customer_id = (select auth.uid())
  and not exists (
    select 1 from public.business_accounts b
    where b.id = business_conversations.business_id and b.owner_id = (select auth.uid())
  )
  and exists (
    select 1 from public.business_accounts b
    where b.id = business_conversations.business_id
      and private.business_is_publicly_verified(b.id)
      and not private.is_blocked_with(b.owner_id)
  )
  and not private.is_suspended((select auth.uid()))
);

drop policy if exists "business conversation participants send" on public.business_messages;
create policy "business conversation participants send" on public.business_messages
for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and not private.is_suspended((select auth.uid()))
  and exists (
    select 1
    from public.business_conversations c
    join public.business_accounts b on b.id = c.business_id
    where c.id = business_messages.conversation_id
      and (c.customer_id = (select auth.uid()) or b.owner_id = (select auth.uid()))
      and private.business_is_publicly_verified(b.id)
      and not private.is_suspended(b.owner_id)
      and not private.is_blocked_with(
        case when c.customer_id = (select auth.uid()) then b.owner_id else c.customer_id end
      )
  )
);

drop policy if exists "business story reactions own insert" on public.business_story_reactions;
create policy "business story reactions own insert" on public.business_story_reactions
for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.business_stories s
    join public.business_accounts b on b.id = s.business_id
    where s.id = business_story_reactions.story_id
      and s.expires_at > pg_catalog.now()
      and private.business_is_publicly_verified(b.id)
      and not private.is_blocked_with(b.owner_id)
  )
);

drop policy if exists "business story views own insert" on public.business_story_views;
create policy "business story views own insert" on public.business_story_views
for insert to authenticated
with check (
  viewer_id = (select auth.uid())
  and exists (
    select 1
    from public.business_stories s
    join public.business_accounts b on b.id = s.business_id
    where s.id = business_story_views.story_id
      and s.expires_at > pg_catalog.now()
      and private.business_is_publicly_verified(b.id)
      and b.owner_id <> (select auth.uid())
      and not private.is_blocked_with(b.owner_id)
  )
);

drop policy if exists business_media_profile_read on storage.objects;
create policy business_media_profile_read on storage.objects
for select to authenticated
using (
  bucket_id = 'business-media'
  and exists (
    select 1
    from public.business_profiles p
    join public.business_accounts b on b.id = p.business_id
    where (p.logo_path = objects.name or p.cover_path = objects.name)
      and private.business_is_publicly_verified(b.id)
  )
);

drop policy if exists business_media_published_read on storage.objects;
create policy business_media_published_read on storage.objects
for select to authenticated
using (
  bucket_id = 'business-media'
  and (
    exists (
      select 1
      from public.business_posts p
      join public.business_accounts b on b.id = p.business_id
      where p.media_path = objects.name
        and p.status = 'published'
        and private.business_is_publicly_verified(b.id)
    )
    or exists (
      select 1
      from public.business_stories s
      join public.business_accounts b on b.id = s.business_id
      where s.media_path = objects.name
        and s.expires_at > pg_catalog.now()
        and private.business_is_publicly_verified(b.id)
    )
  )
);
