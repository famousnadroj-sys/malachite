-- Remove permissive default table ACLs. RLS remains the row-level authorization layer.
revoke all privileges on table
 public.business_accounts,public.business_subscriptions,public.business_profiles,public.business_posts,public.business_stories,
 public.business_post_comments,public.business_post_reactions,public.business_follows,public.business_story_views,public.business_story_reactions,
 public.business_conversations,public.business_messages
from anon,authenticated;

grant select on public.business_accounts,public.business_profiles,public.business_posts,public.business_stories,public.business_post_comments to anon,authenticated;
grant select on public.business_subscriptions,public.business_post_reactions,public.business_follows,public.business_story_views,public.business_story_reactions to authenticated;
grant select,insert on public.business_conversations to authenticated;
grant select,insert,delete on public.business_messages to authenticated;
grant update on public.business_profiles to authenticated;
grant insert,update,delete on public.business_posts to authenticated;
grant insert,delete on public.business_stories to authenticated;
grant insert,delete on public.business_post_comments to authenticated;
grant insert,delete on public.business_post_reactions to authenticated;
grant insert,delete on public.business_follows to authenticated;
grant insert on public.business_story_views to authenticated;
grant insert,delete on public.business_story_reactions to authenticated;