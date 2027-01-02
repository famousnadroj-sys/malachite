-- Keep Social child records behind the same visibility boundary as their parent post.
-- RLS on the parent table does not automatically protect direct queries to child tables.
drop policy if exists community_post_reactions_read on public.community_post_reactions;
create policy community_post_reactions_read
on public.community_post_reactions
for select
to authenticated
using (
  exists (
    select 1
    from public.community_posts p
    join public.profiles author_profile on author_profile.id = p.author_id
    where p.id = community_post_reactions.post_id
      and (
        p.author_id = (select auth.uid())
        or (
          p.visibility = 'public'
          and author_profile.profile_private = false
          and not private.is_blocked_with(p.author_id)
          and not private.is_suspended(p.author_id)
          and not private.is_suspended((select auth.uid()))
        )
      )
  )
);

drop policy if exists community_post_comments_read on public.community_post_comments;
create policy community_post_comments_read
on public.community_post_comments
for select
to authenticated
using (
  exists (
    select 1
    from public.community_posts p
    join public.profiles author_profile on author_profile.id = p.author_id
    where p.id = community_post_comments.post_id
      and (
        p.author_id = (select auth.uid())
        or (
          p.visibility = 'public'
          and author_profile.profile_private = false
          and not private.is_blocked_with(p.author_id)
          and not private.is_suspended(p.author_id)
          and not private.is_suspended((select auth.uid()))
        )
      )
  )
);
