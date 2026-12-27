-- Apply the existing personal block relationship to the Business directory and inbox.
drop policy if exists "business accounts public active or owner" on public.business_accounts;
create policy "business accounts public active or owner" on public.business_accounts for select to anon,authenticated
using (owner_id=(select auth.uid()) or (account_status='active' and subscription_status='active' and subscription_ends_at>now() and ((select auth.uid()) is null or not private.is_blocked_with(owner_id))));

drop policy if exists "business profiles public active or owner" on public.business_profiles;
create policy "business profiles public active or owner" on public.business_profiles for select to anon,authenticated
using (exists (select 1 from public.business_accounts b where b.id=business_id and (b.owner_id=(select auth.uid()) or (b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now() and ((select auth.uid()) is null or not private.is_blocked_with(b.owner_id))))));

drop policy if exists "business posts public published or owner" on public.business_posts;
create policy "business posts public published or owner" on public.business_posts for select to anon,authenticated
using (exists (select 1 from public.business_accounts b where b.id=business_id and (b.owner_id=(select auth.uid()) or (status='published' and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now() and ((select auth.uid()) is null or not private.is_blocked_with(b.owner_id))))));

drop policy if exists "business stories public active or owner" on public.business_stories;
create policy "business stories public active or owner" on public.business_stories for select to anon,authenticated
using (expires_at>now() and exists (select 1 from public.business_accounts b where b.id=business_id and (b.owner_id=(select auth.uid()) or (b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now() and ((select auth.uid()) is null or not private.is_blocked_with(b.owner_id))))));

drop policy if exists "business conversation participants messages read" on public.business_messages;
create policy "business conversation participants messages read" on public.business_messages for select to authenticated
using (exists (select 1 from public.business_conversations c join public.business_accounts b on b.id=c.business_id where c.id=conversation_id and (c.customer_id=(select auth.uid()) or b.owner_id=(select auth.uid())) and not private.is_blocked_with(case when c.customer_id=(select auth.uid()) then b.owner_id else c.customer_id end)));

drop policy if exists "business conversation participants send" on public.business_messages;
create policy "business conversation participants send" on public.business_messages for insert to authenticated
with check (sender_id=(select auth.uid()) and not private.is_suspended((select auth.uid())) and exists (
 select 1 from public.business_conversations c join public.business_accounts b on b.id=c.business_id
 where c.id=conversation_id and (c.customer_id=(select auth.uid()) or b.owner_id=(select auth.uid()))
 and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now()
 and not private.is_suspended(b.owner_id)
 and not private.is_blocked_with(case when c.customer_id=(select auth.uid()) then b.owner_id else c.customer_id end)
));