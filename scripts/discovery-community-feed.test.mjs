import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync('app-core.js', 'utf8');
const css = readFileSync('malachite-refinement.css', 'utf8');
const html = readFileSync('index.html', 'utf8');
const sw = readFileSync('sw.js', 'utf8');

test('dating discovery leads with real profiles and keeps the first action focused on meeting people', () => {
  const start = app.indexOf('function home(){');
  const end = app.indexOf('\nfunction matchPage()', start);
  assert.ok(start >= 0 && end > start, 'home page renderer must exist');
  const home = app.slice(start, end);
  assert.match(home, /Et si cette rencontre/);
  assert.match(home, /Trouver une personne/);
  assert.match(home, /Quelques profils à découvrir/);
  assert.match(home, /malDiscoverGroupedCards\(visible\)/);
  assert.match(home, /mal-discover-gallery/, 'the existing illustrative gallery must remain part of the dating experience');
  assert.match(home, /mal-discover-photo-strip/, 'illustrative photography must remain visible alongside member profiles');
  assert.match(home, /malCommunityFeed\(o\)/, 'the community feed must be part of the discovery experience');
});

test('community feed uses only public profile introductions and escapes member content', () => {
  const start = app.indexOf('function malCommunityFeed(rows){');
  const end = app.indexOf('\nfunction home()', start);
  assert.ok(start >= 0 && end > start, 'community feed renderer must exist');
  const feed = app.slice(start, end);
  assert.match(feed, /!p\.profile_private/, 'private profiles must never enter the feed');
  assert.match(feed, /typeof x\.q==='string'&&typeof x\.a==='string'/, 'feed items must use validated prompt answers');
  assert.match(feed, /esc\(prompt\.q\)/);
  assert.match(feed, /esc\(prompt\.a\)/);
  assert.match(feed, /esc\(p\.id\)/);
  assert.match(feed, /talk\(/, 'feed entries must lead to a conversation');
  assert.doesNotMatch(feed, /insert\(|from\(['"]posts['"]\)/, 'the presentation must not imply that an unimplemented post-write API exists');
});

test('dating-first feed visual layer is loaded by both web and installed-app shells', () => {
  assert.match(css, /\.mal-community-feed-list/);
  assert.match(css, /\.mal-discover-preview-grid/);
  assert.match(css, /@media\(max-width:520px\)/);
  const asset = 'malachite-refinement.css?v=20261228-sitewide-finish-v40';
  assert.ok(html.includes(asset), 'web page must load the new stylesheet version');
  assert.equal(sw.split(asset).length - 1, 2, 'both service-worker shells must precache the current stylesheet');
});

test('community feed subscribes to social changes and tears down subscriptions across account switches', () => {
  const social = readFileSync('malachite-social.js', 'utf8');
  assert.match(social, /community_posts/);
  assert.match(social, /community_post_reactions/);
  assert.match(social, /community_post_comments/);
  assert.match(social, /\.on\('postgres_changes'/);
  assert.match(social, /removeChannel\(feedChannel\)/);
  assert.match(social, /active\.id===u\.id/);
  assert.match(social, /refreshPending/);
  assert.match(social, /if\(loading\)\{refreshPending=true;return\}/, 'a new account must be reloaded after an older account request finishes');
});

test('community feed Realtime tables are added idempotently to the staging publication', () => {
  const migration = readFileSync('supabase/migrations/20261228190000_community_feed_realtime.sql', 'utf8');
  for (const table of ['community_posts', 'community_post_reactions', 'community_post_comments']) {
    assert.match(migration, new RegExp("'" + table + "'"), 'each community table must be included');
  }
  assert.match(migration, /tablename = v_table/);
  assert.match(migration, /ALTER PUBLICATION supabase_realtime ADD TABLE public\.%I/);
});

test('community feed remounts and reloads when a different member signs in', () => {
  const social = readFileSync('malachite-social.js', 'utf8');
  assert.match(social, /el\.dataset\.malSocialMountedUid===u\.id/);
  assert.match(social, /el\.dataset\.malSocialMountedUid=u\.id;load\(\)/);
  assert.doesNotMatch(social, /el\.dataset\.malSocialMounted==='1'&&uidLoaded===u\.id/);
});

test('private community posts cannot be redistributed and own posts do not expose unsupported self-interactions', () => {
  const social = readFileSync('malachite-social.js', 'utf8');
  const socialCss = readFileSync('malachite-social.css', 'utf8');
  assert.match(social, /malachite-social\.css\?v=20261228-social-feed-v5/);
  assert.match(sw, /malachite-social\.css\?v=20261228-social-feed-v5/);
  assert.match(socialCss, /\.mal-social-private-label\{/);
  assert.match(social, /if\(p\.visibility==='public'\)/, 'share actions must be restricted to public posts');
  assert.match(social, /else actions='<span class="mal-social-private-label">Publication privée · visible par toi<\/span>'/);
  assert.match(social, /if\(p\.author_id!==u\.id\)actions\+='.*data-social-like/s, 'like and comment controls must not appear on the author’s own post');
  assert.match(social, /data-social-share=/);
  assert.match(social, /data-social-group=/);
  assert.match(social, /data-social-story=/);
});

test('community feed database policies protect private profiles, blocks, suspensions and private media', () => {
  const migration = readFileSync('supabase/migrations/20261228180000_community_social_feed_v1.sql', 'utf8');
  assert.match(migration, /visibility='public' and exists\(select 1 from public\.profiles p where p\.id=community_posts\.author_id and p\.profile_private=false\)/);
  assert.match(migration, /not private\.is_blocked_with\(author_id\) and not private\.is_suspended\(author_id\)/);
  assert.match(migration, /author_id=\(select auth\.uid\(\)\)/, 'members may read their own private posts');
  assert.match(migration, /p\.visibility='public' and p\.author_id<>\(select auth\.uid\(\)\)/, 'reactions and comments are limited to other members’ public posts');
  assert.match(migration, /values\('community-media','community-media',false,52428800/);
  assert.match(migration, /create policy community_media_read_allowed[\s\S]*?bucket_id='community-media'/);
  assert.match(migration, /bucket_id='community-media' and \(\s*\(storage\.foldername\(name\)\)\[1\]=\(select auth\.uid\(\)\)::text or exists/s);
});

test('community feed network reads and reactions are bounded so slow connections cannot lock the feed', () => {
  const social = readFileSync('malachite-social.js', 'utf8');
  assert.ok(social.includes('function bounded(request,ms,label)'));
  assert.ok(social.includes('function optional(request,ms,label)'), 'profile and engagement side queries must fail softly without hiding the feed');
  assert.ok(social.includes("optional(c.from('profiles')"));
  assert.ok(social.includes("optional(c.from('community_post_reactions')"));
  assert.ok(social.includes("optional(c.from('community_post_comments')"));
  assert.ok(social.includes("bounded(c.from('community_posts')"));
  assert.ok(social.includes('.finally(function(){if(timer)window.clearTimeout(timer)})'));
});


test('group chat reads and media signing are bounded on slow connections', () => {
  const groups = readFileSync('malachite-groups.js', 'utf8');
  assert.ok(groups.includes('function bounded(request,ms,label)'), 'group requests must have a shared timeout guard');
  assert.ok(groups.includes("bounded(client().from('chat_group_members')"));
  assert.ok(groups.includes("bounded(client().from('chat_group_messages')"));
  assert.ok(groups.includes("bounded(client().storage.from('group-chat-media').createSignedUrl"));
  assert.ok(groups.includes("bounded(client().rpc('send_chat_group_message'"));
  assert.ok(groups.includes('.finally(function(){if(timer)window.clearTimeout(timer)})'));
});
