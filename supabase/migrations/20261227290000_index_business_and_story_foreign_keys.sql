-- Cover high-traffic foreign-key lookups used by business messaging and story viewers.
-- Existing leading-key indexes already cover conversation_id, post_id, and story_id paths.
create index if not exists business_messages_sender_id_idx
  on public.business_messages (sender_id);
create index if not exists business_post_comments_author_id_idx
  on public.business_post_comments (author_id);
create index if not exists business_post_reactions_user_id_idx
  on public.business_post_reactions (user_id);
create index if not exists business_story_reactions_user_id_idx
  on public.business_story_reactions (user_id);
create index if not exists business_story_views_viewer_id_idx
  on public.business_story_views (viewer_id);
create index if not exists business_subscriptions_business_id_idx
  on public.business_subscriptions (business_id);
create index if not exists story_reactions_reactor_id_idx
  on public.story_reactions (reactor_id);
create index if not exists story_views_viewer_id_idx
  on public.story_views (viewer_id);
