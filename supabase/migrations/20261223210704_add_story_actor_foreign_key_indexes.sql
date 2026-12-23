-- Add covering indexes for story interaction foreign keys.
-- These indexes improve viewer/reactor lookups and referenced-user cleanup.
create index if not exists story_reactions_reactor_id_idx
  on public.story_reactions (reactor_id);

create index if not exists story_views_viewer_id_idx
  on public.story_views (viewer_id);
