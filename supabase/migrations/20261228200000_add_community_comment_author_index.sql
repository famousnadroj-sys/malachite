create index if not exists community_post_comments_author_idx
  on public.community_post_comments (author_id);
