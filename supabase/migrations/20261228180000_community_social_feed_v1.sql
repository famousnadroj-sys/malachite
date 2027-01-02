-- Malachite social feed v1. Staging-first; private media with RLS.
create table if not exists public.community_posts (
 id uuid primary key default gen_random_uuid(),
 author_id uuid not null references auth.users(id) on delete cascade,
 body text not null default '',
 media_type text not null default 'none' check(media_type in ('none','image','video')),
 media_path text,
 visibility text not null default 'public' check(visibility in ('public','private')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint community_posts_content_check check(char_length(body)<=3000 and (char_length(btrim(body))>0 or media_path is not null)),
 constraint community_posts_media_check check((media_type='none' and media_path is null) or (media_type in ('image','video') and media_path is not null))
);
create index if not exists community_posts_feed_idx on public.community_posts(created_at desc) where visibility='public';
create index if not exists community_posts_author_idx on public.community_posts(author_id,created_at desc);
create table if not exists public.community_post_reactions (
 post_id uuid not null references public.community_posts(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 reaction text not null default 'like' check(reaction in ('like','love','support')),
 created_at timestamptz not null default now(),
 primary key(post_id,user_id)
);
create table if not exists public.community_post_comments (
 id uuid primary key default gen_random_uuid(),
 post_id uuid not null references public.community_posts(id) on delete cascade,
 author_id uuid not null references auth.users(id) on delete cascade,
 body text not null check(char_length(btrim(body)) between 1 and 1200),
 created_at timestamptz not null default now()
);
create index if not exists community_post_comments_post_idx on public.community_post_comments(post_id,created_at);
alter table public.community_posts enable row level security;
alter table public.community_post_reactions enable row level security;
alter table public.community_post_comments enable row level security;
create policy community_posts_read on public.community_posts for select to authenticated using (
 author_id=(select auth.uid()) or (
  visibility='public' and exists(select 1 from public.profiles p where p.id=community_posts.author_id and p.profile_private=false)
  and not private.is_blocked_with(author_id) and not private.is_suspended(author_id)
 )
);
create policy community_posts_insert_own on public.community_posts for insert to authenticated with check(author_id=(select auth.uid()) and not private.is_suspended((select auth.uid())));
create policy community_posts_update_own on public.community_posts for update to authenticated using(author_id=(select auth.uid())) with check(author_id=(select auth.uid()) and not private.is_suspended((select auth.uid())));
create policy community_posts_delete_own on public.community_posts for delete to authenticated using(author_id=(select auth.uid()));
create policy community_post_reactions_read on public.community_post_reactions for select to authenticated using(exists(select 1 from public.community_posts p where p.id=post_id));
create policy community_post_reactions_insert_own on public.community_post_reactions for insert to authenticated with check(
 user_id=(select auth.uid()) and not private.is_suspended((select auth.uid()))
 and exists(select 1 from public.community_posts p where p.id=post_id and p.visibility='public' and p.author_id<>(select auth.uid()))
);
create policy community_post_reactions_delete_own on public.community_post_reactions for delete to authenticated using(user_id=(select auth.uid()));
create policy community_post_comments_read on public.community_post_comments for select to authenticated using(exists(select 1 from public.community_posts p where p.id=post_id));
create policy community_post_comments_insert_own on public.community_post_comments for insert to authenticated with check(
 author_id=(select auth.uid()) and not private.is_suspended((select auth.uid()))
 and exists(select 1 from public.community_posts p where p.id=post_id and p.visibility='public' and p.author_id<>(select auth.uid()))
);
create policy community_post_comments_delete_own on public.community_post_comments for delete to authenticated using(author_id=(select auth.uid()));
grant select,insert,update,delete on public.community_posts to authenticated;
grant select,insert,delete on public.community_post_reactions to authenticated;
grant select,insert,delete on public.community_post_comments to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('community-media','community-media',false,52428800,array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime'])
on conflict(id) do update set public=false,file_size_limit=52428800,allowed_mime_types=excluded.allowed_mime_types;
create policy community_media_upload_own on storage.objects for insert to authenticated with check(bucket_id='community-media' and (storage.foldername(name))[1]=(select auth.uid())::text and not private.is_suspended((select auth.uid())));
create policy community_media_read_allowed on storage.objects for select to authenticated using(
 bucket_id='community-media' and (
  (storage.foldername(name))[1]=(select auth.uid())::text or exists(
   select 1 from public.community_posts p join public.profiles pr on pr.id=p.author_id
   where p.media_path=storage.objects.name and p.visibility='public' and pr.profile_private=false
   and not private.is_blocked_with(p.author_id) and not private.is_suspended(p.author_id)
  )
 )
);
create policy community_media_delete_own on storage.objects for delete to authenticated using(bucket_id='community-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
