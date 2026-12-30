-- Disposable fixture for the Social feed client ACL regression test.
-- The preceding effective_authenticated_acl_fixture.sql creates roles and auth.uid().
create table public.community_posts (
  id uuid primary key,
  author_id uuid not null,
  visibility text not null default 'public'
);
create table public.community_post_comments (
  id uuid primary key,
  post_id uuid not null,
  author_id uuid not null
);
create table public.community_post_reactions (
  id uuid primary key,
  post_id uuid not null,
  user_id uuid not null
);

alter table public.community_posts enable row level security;
alter table public.community_post_comments enable row level security;
alter table public.community_post_reactions enable row level security;

create policy community_posts_read_own
  on public.community_posts for select to authenticated
  using (author_id = (select auth.uid()));
create policy community_posts_insert_own
  on public.community_posts for insert to authenticated
  with check (author_id = (select auth.uid()));
create policy community_posts_update_own
  on public.community_posts for update to authenticated
  using (author_id = (select auth.uid()))
  with check (author_id = (select auth.uid()));
create policy community_posts_delete_own
  on public.community_posts for delete to authenticated
  using (author_id = (select auth.uid()));

create policy community_comments_read_own
  on public.community_post_comments for select to authenticated
  using (author_id = (select auth.uid()));
create policy community_comments_insert_own
  on public.community_post_comments for insert to authenticated
  with check (author_id = (select auth.uid()));
create policy community_comments_update_own
  on public.community_post_comments for update to authenticated
  using (author_id = (select auth.uid()))
  with check (author_id = (select auth.uid()));
create policy community_comments_delete_own
  on public.community_post_comments for delete to authenticated
  using (author_id = (select auth.uid()));

create policy community_reactions_read_own
  on public.community_post_reactions for select to authenticated
  using (user_id = (select auth.uid()));
create policy community_reactions_insert_own
  on public.community_post_reactions for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy community_reactions_update_own
  on public.community_post_reactions for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy community_reactions_delete_own
  on public.community_post_reactions for delete to authenticated
  using (user_id = (select auth.uid()));

-- Recreate the over-broad historical client grants found in the test project.
grant all privileges on table
  public.community_posts,
  public.community_post_comments,
  public.community_post_reactions
to anon, authenticated;
