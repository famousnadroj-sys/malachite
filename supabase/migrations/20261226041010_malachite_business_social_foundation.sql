-- Malachite Business social foundation.
-- Applied and verified on isolated staging project sbawknyxcjslvhknomkd only.
-- Production is intentionally untouched.

create table if not exists public.business_accounts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  business_type text not null check (business_type in ('merchant','company','service_provider')),
  plan text not null check (plan in ('essential','growth')),
  account_status text not null default 'pending_verification' check (account_status in ('pending_verification','active','rejected','suspended')),
  verification_status text not null default 'pending' check (verification_status in ('pending','verified','rejected')),
  subscription_status text not null default 'active' check (subscription_status in ('active','expired','refunded','cancelled')),
  subscription_ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.business_subscriptions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.business_accounts(id) on delete cascade,
  plan text not null check (plan in ('essential','growth')),
  amount_usd numeric(8,2) not null check (amount_usd in (3.00,5.00)),
  currency text not null default 'USD' check (currency in ('USD','CDF')),
  payment_provider text,
  provider_reference text unique,
  payment_status text not null default 'pending' check (payment_status in ('pending','paid','failed','refunded')),
  starts_at timestamptz,
  ends_at timestamptz not null,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.business_profiles (
  business_id uuid primary key references public.business_accounts(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 100),
  category text not null check (char_length(category) between 2 and 80),
  description text not null default '' check (char_length(description) <= 600),
  logo_path text,
  cover_path text,
  city text not null default 'Lubumbashi' check (char_length(city) <= 80),
  commune text check (commune is null or char_length(commune) <= 80),
  public_phone text check (public_phone is null or char_length(public_phone) <= 30),
  public_email text check (public_email is null or char_length(public_email) <= 160),
  website_url text check (website_url is null or website_url ~ '^https?://'),
  opening_hours jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.business_posts (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.business_accounts(id) on delete cascade,
  body text not null default '' check (char_length(body) <= 3000),
  media_type text not null default 'none' check (media_type in ('none','image','video')),
  media_path text,
  status text not null default 'draft' check (status in ('draft','published','removed')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint business_posts_content_check check (char_length(body) > 0 or media_path is not null)
);

create table if not exists public.business_stories (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.business_accounts(id) on delete cascade,
  media_type text not null check (media_type in ('image','video')),
  media_path text not null,
  caption text check (caption is null or char_length(caption) <= 500),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  constraint business_stories_expiry_check check (expires_at <= created_at + interval '24 hours 5 minutes')
);

create table if not exists public.business_post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.business_posts(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1200),
  created_at timestamptz not null default now()
);

create table if not exists public.business_post_reactions (
  post_id uuid not null references public.business_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reaction text not null default 'like' check (reaction in ('like','love','support','bravo')),
  created_at timestamptz not null default now(),
  primary key (post_id,user_id)
);

create table if not exists public.business_follows (
  business_id uuid not null references public.business_accounts(id) on delete cascade,
  follower_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (business_id,follower_id)
);

create table if not exists public.business_story_views (
  story_id uuid not null references public.business_stories(id) on delete cascade,
  viewer_id uuid not null references auth.users(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (story_id,viewer_id)
);

create table if not exists public.business_story_reactions (
  story_id uuid not null references public.business_stories(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reaction text not null default 'love' check (reaction in ('like','love','support','bravo')),
  created_at timestamptz not null default now(),
  primary key (story_id,user_id)
);

create index if not exists business_posts_feed_idx on public.business_posts (status,published_at desc);
create index if not exists business_posts_owner_idx on public.business_posts (business_id,created_at desc);
create index if not exists business_stories_active_idx on public.business_stories (expires_at desc);
create index if not exists business_comments_post_idx on public.business_post_comments (post_id,created_at);
create index if not exists business_follows_follower_idx on public.business_follows (follower_id,created_at desc);

alter table public.business_accounts enable row level security;
alter table public.business_subscriptions enable row level security;
alter table public.business_profiles enable row level security;
alter table public.business_posts enable row level security;
alter table public.business_stories enable row level security;
alter table public.business_post_comments enable row level security;
alter table public.business_post_reactions enable row level security;
alter table public.business_follows enable row level security;
alter table public.business_story_views enable row level security;
alter table public.business_story_reactions enable row level security;

create policy "business accounts public active or owner" on public.business_accounts for select to anon, authenticated
using (owner_id = (select auth.uid()) or (account_status='active' and subscription_status='active' and subscription_ends_at>now()));

create policy "business subscriptions owner read" on public.business_subscriptions for select to authenticated
using (exists (select 1 from public.business_accounts b where b.id=business_id and b.owner_id=(select auth.uid())));

create policy "business profiles public active or owner" on public.business_profiles for select to anon, authenticated
using (exists (select 1 from public.business_accounts b where b.id=business_id and (b.owner_id=(select auth.uid()) or (b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now()))));
create policy "business profile owner update" on public.business_profiles for update to authenticated
using (exists (select 1 from public.business_accounts b where b.id=business_id and b.owner_id=(select auth.uid()) and b.account_status in ('pending_verification','active')))
with check (exists (select 1 from public.business_accounts b where b.id=business_id and b.owner_id=(select auth.uid()) and b.account_status in ('pending_verification','active')));

create policy "business posts public published or owner" on public.business_posts for select to anon, authenticated
using (exists (select 1 from public.business_accounts b where b.id=business_id and (b.owner_id=(select auth.uid()) or (status='published' and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now()))));
create policy "business posts owner insert" on public.business_posts for insert to authenticated
with check (exists (select 1 from public.business_accounts b where b.id=business_id and b.owner_id=(select auth.uid()) and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now()));
create policy "business posts owner update" on public.business_posts for update to authenticated
using (exists (select 1 from public.business_accounts b where b.id=business_id and b.owner_id=(select auth.uid()) and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now()))
with check (exists (select 1 from public.business_accounts b where b.id=business_id and b.owner_id=(select auth.uid()) and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now()));
create policy "business posts owner delete" on public.business_posts for delete to authenticated
using (exists (select 1 from public.business_accounts b where b.id=business_id and b.owner_id=(select auth.uid())));

create policy "business stories public active or owner" on public.business_stories for select to anon, authenticated
using (expires_at>now() and exists (select 1 from public.business_accounts b where b.id=business_id and (b.owner_id=(select auth.uid()) or (b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now()))));
create policy "business stories owner insert" on public.business_stories for insert to authenticated
with check (exists (select 1 from public.business_accounts b where b.id=business_id and b.owner_id=(select auth.uid()) and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now()));
create policy "business stories owner delete" on public.business_stories for delete to authenticated
using (exists (select 1 from public.business_accounts b where b.id=business_id and b.owner_id=(select auth.uid())));

create policy "business comments read published" on public.business_post_comments for select to anon, authenticated
using (exists (select 1 from public.business_posts p join public.business_accounts b on b.id=p.business_id where p.id=post_id and ((p.status='published' and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now()) or b.owner_id=(select auth.uid()))));
create policy "business comments insert authenticated" on public.business_post_comments for insert to authenticated
with check (author_id=(select auth.uid()) and not private.is_suspended((select auth.uid())) and exists (select 1 from public.business_posts p join public.business_accounts b on b.id=p.business_id where p.id=post_id and p.status='published' and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now() and not private.is_suspended(b.owner_id)));
create policy "business comments delete author or owner" on public.business_post_comments for delete to authenticated
using (author_id=(select auth.uid()) or exists (select 1 from public.business_posts p join public.business_accounts b on b.id=p.business_id where p.id=post_id and b.owner_id=(select auth.uid())));

create policy "business reactions read published" on public.business_post_reactions for select to authenticated
using (exists (select 1 from public.business_posts p join public.business_accounts b on b.id=p.business_id where p.id=post_id and ((p.status='published' and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now()) or b.owner_id=(select auth.uid()))));
create policy "business reactions insert own" on public.business_post_reactions for insert to authenticated
with check (user_id=(select auth.uid()) and not private.is_suspended((select auth.uid())) and exists (select 1 from public.business_posts p join public.business_accounts b on b.id=p.business_id where p.id=post_id and p.status='published' and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now()));
create policy "business reactions delete own" on public.business_post_reactions for delete to authenticated
using (user_id=(select auth.uid()));

create policy "business follows visible to follower or owner" on public.business_follows for select to authenticated
using (follower_id=(select auth.uid()) or exists (select 1 from public.business_accounts b where b.id=business_id and b.owner_id=(select auth.uid())));
create policy "business follows insert own" on public.business_follows for insert to authenticated
with check (follower_id=(select auth.uid()) and not exists (select 1 from public.business_accounts b where b.id=business_id and b.owner_id=(select auth.uid())) and exists (select 1 from public.business_accounts b where b.id=business_id and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now()) and not private.is_suspended((select auth.uid())));
create policy "business follows delete own" on public.business_follows for delete to authenticated
using (follower_id=(select auth.uid()));

create policy "business story views owner or viewer read" on public.business_story_views for select to authenticated
using (viewer_id=(select auth.uid()) or exists (select 1 from public.business_stories s join public.business_accounts b on b.id=s.business_id where s.id=story_id and b.owner_id=(select auth.uid())));
create policy "business story views own insert" on public.business_story_views for insert to authenticated
with check (viewer_id=(select auth.uid()) and exists (select 1 from public.business_stories s join public.business_accounts b on b.id=s.business_id where s.id=story_id and s.expires_at>now() and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now() and b.owner_id<>(select auth.uid())));

create policy "business story reactions owner or user read" on public.business_story_reactions for select to authenticated
using (user_id=(select auth.uid()) or exists (select 1 from public.business_stories s join public.business_accounts b on b.id=s.business_id where s.id=story_id and b.owner_id=(select auth.uid())));
create policy "business story reactions own insert" on public.business_story_reactions for insert to authenticated
with check (user_id=(select auth.uid()) and exists (select 1 from public.business_stories s join public.business_accounts b on b.id=s.business_id where s.id=story_id and s.expires_at>now() and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now()));
create policy "business story reactions own delete" on public.business_story_reactions for delete to authenticated
using (user_id=(select auth.uid()));

grant select on public.business_accounts,public.business_profiles,public.business_posts,public.business_stories,public.business_post_comments to anon,authenticated;
grant select on public.business_subscriptions,public.business_post_reactions,public.business_follows,public.business_story_views,public.business_story_reactions to authenticated;
grant update on public.business_profiles to authenticated;
grant insert,update,delete on public.business_posts to authenticated;
grant insert,delete on public.business_stories to authenticated;
grant insert,delete on public.business_post_comments to authenticated;
grant insert,delete on public.business_post_reactions to authenticated;
grant insert,delete on public.business_follows to authenticated;
grant insert on public.business_story_views to authenticated;
grant insert,delete on public.business_story_reactions to authenticated;
