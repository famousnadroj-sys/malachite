-- Separate Business inbox; never mixes with personal dating conversations.
create table if not exists public.business_conversations (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.business_accounts(id) on delete cascade,
 customer_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique (business_id,customer_id)
);
create table if not exists public.business_messages (
 id uuid primary key default gen_random_uuid(),
 conversation_id uuid not null references public.business_conversations(id) on delete cascade,
 sender_id uuid not null references auth.users(id) on delete cascade,
 body text not null check (char_length(body) between 1 and 3000),
 created_at timestamptz not null default now(),
 read_at timestamptz
);
create index if not exists business_conversations_customer_idx on public.business_conversations(customer_id,updated_at desc);
create index if not exists business_messages_thread_idx on public.business_messages(conversation_id,created_at asc);
alter table public.business_conversations enable row level security;
alter table public.business_messages enable row level security;

create policy "business conversations participants read" on public.business_conversations for select to authenticated
using (customer_id=(select auth.uid()) or exists (select 1 from public.business_accounts b where b.id=business_id and b.owner_id=(select auth.uid())));
create policy "business customers start conversation" on public.business_conversations for insert to authenticated
with check (customer_id=(select auth.uid()) and not exists (select 1 from public.business_accounts b where b.id=business_id and b.owner_id=(select auth.uid())) and exists (select 1 from public.business_accounts b where b.id=business_id and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now()) and not private.is_suspended((select auth.uid())));

create policy "business conversation participants messages read" on public.business_messages for select to authenticated
using (exists (select 1 from public.business_conversations c join public.business_accounts b on b.id=c.business_id where c.id=conversation_id and (c.customer_id=(select auth.uid()) or b.owner_id=(select auth.uid()))));
create policy "business conversation participants send" on public.business_messages for insert to authenticated
with check (sender_id=(select auth.uid()) and not private.is_suspended((select auth.uid())) and exists (select 1 from public.business_conversations c join public.business_accounts b on b.id=c.business_id where c.id=conversation_id and (c.customer_id=(select auth.uid()) or b.owner_id=(select auth.uid())) and b.account_status='active' and b.subscription_status='active' and b.subscription_ends_at>now()));
create policy "business message sender delete" on public.business_messages for delete to authenticated
using (sender_id=(select auth.uid()));

grant select,insert on public.business_conversations to authenticated;
grant select,insert,delete on public.business_messages to authenticated;