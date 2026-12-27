-- Harden interactions against blocks/suspensions and restrict conversation timestamp updates.
alter table public.business_subscriptions
 add column if not exists amount_cdf numeric(14,2),
 add constraint business_subscription_plan_amount_check check (
  (plan='essential' and amount_usd=3.00) or (plan='growth' and amount_usd=5.00)
 ),
 add constraint business_subscription_currency_amount_check check (
  (currency='USD' and amount_cdf is null) or (currency='CDF' and amount_cdf is not null and amount_cdf>0)
 );

drop policy if exists "business comments insert authenticated" on public.business_post_comments;
create policy "business comments insert authenticated" on public.business_post_comments for insert to authenticated
with check (author_id=(select auth.uid()) and not private.is_suspended((select auth.uid())) and exists (
 select 1 from public.business_posts p join public.business_accounts b on b.id=p.business_id
 where p.id=post_id and p.status='published' and b.account_status='active' and b.subscription_status='active'
 and b.subscription_ends_at>now() and not private.is_suspended(b.owner_id) and not private.is_blocked_with(b.owner_id)
));

drop policy if exists "business reactions insert own" on public.business_post_reactions;
create policy "business reactions insert own" on public.business_post_reactions for insert to authenticated
with check (user_id=(select auth.uid()) and not private.is_suspended((select auth.uid())) and exists (
 select 1 from public.business_posts p join public.business_accounts b on b.id=p.business_id
 where p.id=post_id and p.status='published' and b.account_status='active' and b.subscription_status='active'
 and b.subscription_ends_at>now() and not private.is_blocked_with(b.owner_id)
));

drop policy if exists "business follows insert own" on public.business_follows;
create policy "business follows insert own" on public.business_follows for insert to authenticated
with check (follower_id=(select auth.uid()) and not exists (
 select 1 from public.business_accounts b where b.id=business_id and b.owner_id=(select auth.uid())
) and exists (
 select 1 from public.business_accounts b where b.id=business_id and b.account_status='active'
 and b.subscription_status='active' and b.subscription_ends_at>now() and not private.is_blocked_with(b.owner_id)
) and not private.is_suspended((select auth.uid())));

drop policy if exists "business story views own insert" on public.business_story_views;
create policy "business story views own insert" on public.business_story_views for insert to authenticated
with check (viewer_id=(select auth.uid()) and exists (
 select 1 from public.business_stories s join public.business_accounts b on b.id=s.business_id
 where s.id=story_id and s.expires_at>now() and b.account_status='active' and b.subscription_status='active'
 and b.subscription_ends_at>now() and b.owner_id<>(select auth.uid()) and not private.is_blocked_with(b.owner_id)
));

drop policy if exists "business story reactions own insert" on public.business_story_reactions;
create policy "business story reactions own insert" on public.business_story_reactions for insert to authenticated
with check (user_id=(select auth.uid()) and exists (
 select 1 from public.business_stories s join public.business_accounts b on b.id=s.business_id
 where s.id=story_id and s.expires_at>now() and b.account_status='active' and b.subscription_status='active'
 and b.subscription_ends_at>now() and not private.is_blocked_with(b.owner_id)
));

drop policy if exists "business customers start conversation" on public.business_conversations;
create policy "business customers start conversation" on public.business_conversations for insert to authenticated
with check (customer_id=(select auth.uid()) and not exists (
 select 1 from public.business_accounts b where b.id=business_id and b.owner_id=(select auth.uid())
) and exists (
 select 1 from public.business_accounts b where b.id=business_id and b.account_status='active'
 and b.subscription_status='active' and b.subscription_ends_at>now() and not private.is_blocked_with(b.owner_id)
) and not private.is_suspended((select auth.uid())));

create policy "business conversation participants update timestamp" on public.business_conversations for update to authenticated
using (customer_id=(select auth.uid()) or exists (
 select 1 from public.business_accounts b where b.id=business_id and b.owner_id=(select auth.uid())
))
with check (customer_id=(select auth.uid()) or exists (
 select 1 from public.business_accounts b where b.id=business_id and b.owner_id=(select auth.uid())
));
grant update(updated_at) on public.business_conversations to authenticated;

drop policy if exists business_media_owner_upload on storage.objects;
create policy business_media_owner_upload on storage.objects for insert to authenticated
with check (bucket_id='business-media' and (storage.foldername(name))[2]=(select auth.uid())::text
 and not private.is_suspended((select auth.uid())) and exists (
  select 1 from public.business_accounts b where b.id::text=(storage.foldername(name))[1]
  and b.owner_id=(select auth.uid()) and b.account_status='active'
  and b.subscription_status='active' and b.subscription_ends_at>now()
));