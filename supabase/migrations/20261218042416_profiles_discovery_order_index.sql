-- Match the discovery feed's ORDER BY created_at DESC LIMIT 60 query.
-- This lets Postgres retrieve the newest visible profiles without sorting the full table as membership grows.
create index if not exists profiles_created_at_desc_idx
  on public.profiles (created_at desc);
