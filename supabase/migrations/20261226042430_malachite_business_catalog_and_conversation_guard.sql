create table if not exists public.business_catalog_items (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.business_accounts(id) on delete cascade,
 item_type text not null check (item_type in ('product','service')),
 name text not null check (char_length(btrim(name)) between 1 and 120),
 description text not null default '' check (char_length(description) <= 1200),
 price_amount numeric(12,2) check (price_amount is null or price_amount >= 0),
 currency text not null default 'USD' check (currency in ('USD','CDF')),
 price_label text not null default '',
 image_path text,
 is_available boolean not null default true,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists business_catalog_items_public_idx on public.business_catalog_items(business_id,is_available,created_at desc);
alter table public.business_catalog_items enable row level security;
drop policy if exists business_catalog_anon_active on public.business_catalog_items;
create policy business_catalog_anon_active on public.business_catalog_items for select to anon
using (is_available and exists (select 1 from public.business_accounts b where b.id=business_id and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now()));
drop policy if exists business_catalog_authenticated_read on public.business_catalog_items;
create policy business_catalog_authenticated_read on public.business_catalog_items for select to authenticated
using (exists (select 1 from public.business_accounts b where b.id=business_id and (b.owner_id=(select auth.uid()) or (is_available and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now() and not private.is_blocked_with(b.owner_id)))));
drop policy if exists business_catalog_owner_insert on public.business_catalog_items;
create policy business_catalog_owner_insert on public.business_catalog_items for insert to authenticated
with check (exists (select 1 from public.business_accounts b where b.id=business_id and b.owner_id=(select auth.uid()) and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now() and not private.is_suspended(b.owner_id)));
drop policy if exists business_catalog_owner_update on public.business_catalog_items;
create policy business_catalog_owner_update on public.business_catalog_items for update to authenticated
using (exists (select 1 from public.business_accounts b where b.id=business_id and b.owner_id=(select auth.uid()) and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now()))
with check (exists (select 1 from public.business_accounts b where b.id=business_id and b.owner_id=(select auth.uid()) and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now()));
drop policy if exists business_catalog_owner_delete on public.business_catalog_items;
create policy business_catalog_owner_delete on public.business_catalog_items for delete to authenticated
using (exists (select 1 from public.business_accounts b where b.id=business_id and b.owner_id=(select auth.uid())));
grant select on public.business_catalog_items to anon,authenticated;
grant insert,update,delete on public.business_catalog_items to authenticated;
revoke update on public.business_conversations from authenticated;
grant update(updated_at) on public.business_conversations to authenticated;