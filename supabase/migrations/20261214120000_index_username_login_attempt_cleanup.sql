-- Keep the bounded 24-hour cleanup of username-login attempts indexed as
-- the table grows, rather than scanning every attempt on each authentication.
create index if not exists username_login_attempts_attempted_at_idx
  on public.username_login_attempts (attempted_at);
