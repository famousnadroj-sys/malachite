-- Limit the Social feed tables to the authenticated app role.
-- RLS policies remain the row-level boundary for normal member CRUD.
-- Remove client-side privileges that bypass RLS or are not used by the app.
revoke all privileges on table
  public.community_posts,
  public.community_post_comments,
  public.community_post_reactions
from anon;

revoke truncate, references, trigger on table
  public.community_posts,
  public.community_post_comments,
  public.community_post_reactions
from authenticated;

grant select, insert, update, delete on table
  public.community_posts,
  public.community_post_comments,
  public.community_post_reactions
to authenticated;
