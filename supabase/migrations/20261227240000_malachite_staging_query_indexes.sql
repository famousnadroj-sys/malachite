-- Focused indexes for the most frequent call and verified Business discovery queries.
create index if not exists call_sessions_active_caller_expiry_idx
  on public.call_sessions(caller_id, expires_at)
  where status in ('pending','accepted');

create index if not exists call_sessions_active_callee_expiry_idx
  on public.call_sessions(callee_id, expires_at)
  where status in ('pending','accepted');

create index if not exists business_stories_business_expiry_idx
  on public.business_stories(business_id, expires_at desc);

create index if not exists business_accounts_public_verified_expiry_idx
  on public.business_accounts(subscription_ends_at desc)
  where account_status = 'active'
    and verification_status = 'verified'
    and subscription_status = 'active';
