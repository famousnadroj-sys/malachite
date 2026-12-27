revoke select on public.business_accounts from anon,authenticated;
grant select(id,business_type,verification_status,account_status,subscription_status,subscription_ends_at) on public.business_accounts to anon;
grant select(id,business_type,plan,account_status,verification_status,subscription_status,subscription_ends_at,created_at,updated_at) on public.business_accounts to authenticated;
revoke select on public.business_post_comments from anon,authenticated;
grant select(id,post_id,body,created_at) on public.business_post_comments to anon,authenticated;