import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8');
const app = read('app-core.js');
const html = read('index.html');
const css = read('malachite-stories.css');
const js = read('malachite-stories.js');
const migration = read('supabase/migrations/20261222100000_malachite_private_stories.sql');
const cleanup = read('supabase/functions/malachite-story-cleanup/index.ts');

test('Stories appear above the Messages conversations and mount without rewriting the chat thread', () => {
  assert.ok(app.includes('<div id="malStoriesMount"></div>'));
  assert.ok(app.includes("if(me&&tab==='chat'&&!open&&window.malStoriesMount)window.malStoriesMount();"));
  assert.ok(html.includes('malachite-stories.css?v=20261222-stories-v1'));
  assert.ok(html.includes('malachite-stories.js?v=20261222-stories-v1'));
  assert.ok(js.includes("document.getElementById('malStoriesMount')"));
});

test('Stories support text, photos, short videos, 24-hour expiry, reactions, views and private replies', () => {
  for (const token of ['kind in (\'text\',\'image\',\'video\')', "interval '24 hours'", 'malachite_story_views', 'malachite_story_reactions']) assert.ok(migration.includes(token));
  for (const token of ['MAX_VIDEO_SECONDS=15', 'MAX_VIDEO=20*1024*1024', 'MAX_IMAGE=10*1024*1024', 'Répondre à la Story', 'loadViewers', 'deleteStory', 'reactToStory', 'markViewed']) assert.ok(js.includes(token));
  assert.ok(js.includes("texte:'Réponse à ta Story : '+text"), 'Story replies must use the existing private message channel');
  assert.ok(js.includes('createSignedUrl(story.media_path,60)'), 'Story media URLs must be short-lived');
});

test('Stories use a private dedicated bucket and server-side audience, block and suspension checks', () => {
  assert.match(migration, /'malachite-stories', 'malachite-stories', false, 20971520/);
  assert.ok(migration.includes('private.can_view_malachite_story'));
  assert.ok(migration.includes('private.is_blocked_with(s.author_id)'));
  assert.ok(migration.includes('grant all on table public.malachite_stories, public.malachite_story_audience, public.malachite_story_views, public.malachite_story_reactions to service_role'));
  assert.ok(migration.includes('private.is_suspended(s.author_id)'));
  assert.ok(migration.includes("s.audience = 'matches'"));
  assert.ok(migration.includes("s.audience = 'custom'"));
  assert.ok(migration.includes('is_included is false'));
  assert.ok(migration.includes('is_included is true'));
  assert.ok(migration.includes('create policy "malachite story media read only by eligible audience"'));
});

test('Story cleanup is server-only, authenticated by a separate secret, and scheduled from Vault', () => {
  assert.ok(cleanup.includes('SUPABASE_SERVICE_ROLE_KEY'));
  assert.ok(cleanup.includes('MALACHITE_STORY_CLEANUP_SECRET'));
  assert.ok(cleanup.includes('x-malachite-story-cleanup'));
  assert.ok(cleanup.includes('.storage.from("malachite-stories").remove(paths)'));
  assert.ok(migration.includes("name = 'malachite_story_cleanup_hook'"));
  assert.ok(migration.includes("name = 'malachite_story_cleanup_url'"));
  assert.ok(!migration.includes('tscsmemsvgacqioncash.supabase.co/functions/v1/malachite-story-cleanup'));
  assert.ok(migration.includes("'malachite-story-expiry-cleanup'"));
});

test('Stories styling remains isolated from existing message bubble and conversation selectors', () => {
  assert.ok(css.split('\n').every(line => !line.trim() || line.trim().startsWith('/*') || line.includes('.mal-story') || line.includes('.mal-stories') || line.includes('@media') || line.includes('@keyframes')));
  assert.ok(!css.includes('body.mal-chat-mode .chat .m'));
});
