-- Keep anonymous public reads independent of the private block-check helper.
drop policy if exists "business accounts public active or owner" on public.business_accounts;
drop policy if exists business_accounts_anon_active on public.business_accounts;
drop policy if exists business_accounts_authenticated_active_or_owner on public.business_accounts;
create policy business_accounts_anon_active on public.business_accounts for select to anon
using (account_status='active' and subscription_status='active' and subscription_ends_at>now());
create policy business_accounts_authenticated_active_or_owner on public.business_accounts for select to authenticated
using (owner_id=(select auth.uid()) or (account_status='active' and subscription_status='active' and subscription_ends_at>now() and not private.is_blocked_with(owner_id)));

drop policy if exists "business profiles public active or owner" on public.business_profiles;
drop policy if exists business_profiles_anon_active on public.business_profiles;
drop policy if exists business_profiles_authenticated_active_or_owner on public.business_profiles;
create policy business_profiles_anon_active on public.business_profiles for select to anon
using (exists (select 1 from public.business_accounts b where b.id=business_id and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now()));
create policy business_profiles_authenticated_active_or_owner on public.business_profiles for select to authenticated
using (exists (select 1 from public.business_accounts b where b.id=business_id and (b.owner_id=(select auth.uid()) or (b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now() and not private.is_blocked_with(b.owner_id)))));

drop policy if exists "business posts public published or owner" on public.business_posts;
drop policy if exists business_posts_anon_published on public.business_posts;
drop policy if exists business_posts_authenticated_published_or_owner on public.business_posts;
create policy business_posts_anon_published on public.business_posts for select to anon
using (status='published' and exists (select 1 from public.business_accounts b where b.id=business_id and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now()));
create policy business_posts_authenticated_published_or_owner on public.business_posts for select to authenticated
using (exists (select 1 from public.business_accounts b where b.id=business_id and (b.owner_id=(select auth.uid()) or (status='published' and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now() and not private.is_blocked_with(b.owner_id)))));

drop policy if exists "business stories public active or owner" on public.business_stories;
drop policy if exists business_stories_anon_active on public.business_stories;
drop policy if exists business_stories_authenticated_active_or_owner on public.business_stories;
create policy business_stories_anon_active on public.business_stories for select to anon
using (expires_at>now() and exists (select 1 from public.business_accounts b where b.id=business_id and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now()));
create policy business_stories_authenticated_active_or_owner on public.business_stories for select to authenticated
using (expires_at>now() and exists (select 1 from public.business_accounts b where b.id=business_id and (b.owner_id=(select auth.uid()) or (b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now() and not private.is_blocked_with(b.owner_id)))));