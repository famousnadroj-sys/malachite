-- Suspended business owners and members cannot publish or alter Business content.
drop policy if exists business_catalog_owner_update on public.business_catalog_items;
create policy business_catalog_owner_update on public.business_catalog_items
for update to authenticated
using (exists (
  select 1 from public.business_accounts b
  where b.id=business_catalog_items.business_id
    and b.owner_id=(select auth.uid())
    and b.account_status='active'
    and b.subscription_status='active'
    and b.subscription_ends_at>now()
    and not private.is_suspended(b.owner_id)
))
with check (exists (
  select 1 from public.business_accounts b
  where b.id=business_catalog_items.business_id
    and b.owner_id=(select auth.uid())
    and b.account_status='active'
    and b.subscription_status='active'
    and b.subscription_ends_at>now()
    and not private.is_suspended(b.owner_id)
));

drop policy if exists "business posts owner insert" on public.business_posts;
create policy "business posts owner insert" on public.business_posts
for insert to authenticated
with check (exists (
  select 1 from public.business_accounts b
  where b.id=business_posts.business_id
    and b.owner_id=(select auth.uid())
    and b.account_status='active'
    and b.subscription_status='active'
    and b.subscription_ends_at>now()
    and not private.is_suspended(b.owner_id)
));

drop policy if exists "business posts owner update" on public.business_posts;
create policy "business posts owner update" on public.business_posts
for update to authenticated
using (exists (
  select 1 from public.business_accounts b
  where b.id=business_posts.business_id
    and b.owner_id=(select auth.uid())
    and b.account_status='active'
    and b.subscription_status='active'
    and b.subscription_ends_at>now()
    and not private.is_suspended(b.owner_id)
))
with check (exists (
  select 1 from public.business_accounts b
  where b.id=business_posts.business_id
    and b.owner_id=(select auth.uid())
    and b.account_status='active'
    and b.subscription_status='active'
    and b.subscription_ends_at>now()
    and not private.is_suspended(b.owner_id)
));

drop policy if exists "business profile owner update" on public.business_profiles;
create policy "business profile owner update" on public.business_profiles
for update to authenticated
using (exists (
  select 1 from public.business_accounts b
  where b.id=business_profiles.business_id
    and b.owner_id=(select auth.uid())
    and b.account_status in ('pending_verification','active')
    and not private.is_suspended(b.owner_id)
))
with check (exists (
  select 1 from public.business_accounts b
  where b.id=business_profiles.business_id
    and b.owner_id=(select auth.uid())
    and b.account_status in ('pending_verification','active')
    and not private.is_suspended(b.owner_id)
));

drop policy if exists "business stories owner insert" on public.business_stories;
create policy "business stories owner insert" on public.business_stories
for insert to authenticated
with check (exists (
  select 1 from public.business_accounts b
  where b.id=business_stories.business_id
    and b.owner_id=(select auth.uid())
    and b.account_status='active'
    and b.subscription_status='active'
    and b.subscription_ends_at>now()
    and not private.is_suspended(b.owner_id)
));

drop policy if exists "business story reactions own insert" on public.business_story_reactions;
create policy "business story reactions own insert" on public.business_story_reactions
for insert to authenticated
with check (
  user_id=(select auth.uid())
  and not private.is_suspended((select auth.uid()))
  and exists (
    select 1 from public.business_stories s
    join public.business_accounts b on b.id=s.business_id
    where s.id=business_story_reactions.story_id
      and s.expires_at>now()
      and private.business_is_publicly_verified(b.id)
      and not private.is_blocked_with(b.owner_id)
  )
);

drop policy if exists "business story views own insert" on public.business_story_views;
create policy "business story views own insert" on public.business_story_views
for insert to authenticated
with check (
  viewer_id=(select auth.uid())
  and not private.is_suspended((select auth.uid()))
  and exists (
    select 1 from public.business_stories s
    join public.business_accounts b on b.id=s.business_id
    where s.id=business_story_views.story_id
      and s.expires_at>now()
      and private.business_is_publicly_verified(b.id)
      and b.owner_id<>(select auth.uid())
      and not private.is_blocked_with(b.owner_id)
  )
);

drop policy if exists business_media_owner_update on storage.objects;
create policy business_media_owner_update on storage.objects
for update to authenticated
using (
  bucket_id='business-media'
  and exists (
    select 1 from public.business_accounts b
    where b.id=(storage.foldername(objects.name))[1]::uuid
      and b.owner_id=(select auth.uid())
      and not private.is_suspended(b.owner_id)
  )
)
with check (
  bucket_id='business-media'
  and (storage.foldername(name))[2]=(select auth.uid())::text
  and not private.is_suspended((select auth.uid()))
  and exists (
    select 1 from public.business_accounts b
    where b.id=(storage.foldername(objects.name))[1]::uuid
      and b.owner_id=(select auth.uid())
      and b.account_status='active'
      and b.subscription_status='active'
      and b.subscription_ends_at>now()
  )
);
