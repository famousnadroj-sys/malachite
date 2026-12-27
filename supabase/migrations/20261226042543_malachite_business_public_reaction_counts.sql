drop policy if exists business_post_reactions_anon_published on public.business_post_reactions;
create policy business_post_reactions_anon_published on public.business_post_reactions
for select to anon using (exists (
 select 1 from public.business_posts p join public.business_accounts b on b.id=p.business_id
 where p.id=business_post_reactions.post_id and p.status='published'
 and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now()
));
grant select(post_id,reaction) on public.business_post_reactions to anon;