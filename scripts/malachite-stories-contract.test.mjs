import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = path => readFileSync(path, 'utf8');
const app = read('app-core.js');
const html = read('index.html');
const css = read('malachite-stories.css');
const js = read('malachite-stories.js');
const schema = read('supabase/migrations/20261222173821_create_private_stories_and_expiry_cleanup.sql');
const audiencePrivacy = read('supabase/migrations/20261222174323_harden_story_audience_column_privacy.sql');
const interactionHardening = read('supabase/migrations/20261222181509_harden_story_interaction_and_suspension.sql');
const mediaPathHardening = read('supabase/migrations/20261222181748_harden_story_media_owner_path.sql');
const cleanup = read('supabase/functions/malachite-story-cleanup/index.ts');
const sw = read('sw.js');

test('Stories appear above Messages while the public member app stays on production', () => {
  assert.ok(/const CACHE = ["']malachite-static-v\d+["'];/.test(sw));
  assert.ok(sw.includes('malachite-stories.css?v=20261225-discover-photo-autoplay-v2'));
  const storyJsAsset = html.match(/malachite-stories\.js\?v=[^"' ]+/)?.[0];
  assert.ok(storyJsAsset, 'the HTML shell must declare a versioned Stories module');
  assert.ok(sw.includes(storyJsAsset), 'the service worker must precache the exact Stories module version from the HTML shell');
  assert.ok(app.includes('<div id="malStoriesMount"><section class="mal-stories"'));
  assert.ok(app.includes("if(me&&tab==='chat'&&!open&&window.malStoriesMount)window.malStoriesMount();"));
  assert.ok(!app.includes("malachite-call-preview-"));
  assert.ok(!app.includes("sbawknyxcjslvhknomkd"));
  const isolatedCallPreview = read('.github/workflows/deploy-call-test-preview.yml');
  assert.ok(isolatedCallPreview.includes('actions/upload-artifact@v4'));
  assert.ok(isolatedCallPreview.includes('noindex,nofollow'));
  assert.ok(!isolatedCallPreview.includes('actions/deploy-pages'));
  assert.ok(html.includes('malachite-stories.css?v=20261225-discover-photo-autoplay-v2'));
  assert.ok(html.includes(storyJsAsset));
  assert.ok(js.includes("document.getElementById('malStoriesMount')"));
});

test('Stories client uses the deployed member schema and private Storage bucket', () => {
  for (const token of ["from('stories')", "from('story_views')", "from('story_reactions')", "storage.from(BUCKET)", "var BUCKET='story-media'", 'owner_id:uid', 'media_type:kind', 'caption:text||', 'audience_user_ids:', 'excluded_user_ids:', 'reactor_id:uid']) assert.ok(js.includes(token), token);
  for (const token of ["from('malachite_stories')", "from('malachite_story_views')", "from('malachite_story_reactions')", "malachite_story_audience", "malachite-stories"]) assert.ok(!js.includes(token), token);
  assert.ok(js.includes("rpc('my_story_match_candidates')"));
  assert.ok(js.includes("createSignedUrl(story.media_path,3600)"), 'Story media links must remain valid for a full hour while a viewer is open.');
});

test('Stories support text, images, short videos, 24-hour expiry, reactions, views and private replies', () => {
  for (const token of ["media_type text", "interval '24 hours'", 'story_views', 'story_reactions']) assert.ok(schema.includes(token));
  for (const token of ['MAX_VIDEO_SECONDS=60', 'MAX_VIDEO=20*1024*1024', 'MAX_IMAGE=10*1024*1024', 'maxlength="400"', '400 caractères maximum', 'loadViewers', 'deleteStory', 'reactToStory', 'markViewed']) assert.ok(js.includes(token));
  assert.ok(js.includes("texte:'Réponse à ta Story : '+text"));
  assert.ok(schema.includes("'story-media'"));
  assert.ok(schema.includes('20971520'));
  assert.ok(schema.includes('image/jpeg'));
});

test('late Story view writes cannot update a different active account', async () => {
  const start = js.indexOf('async function markViewed(story,uid){');
  const end = js.indexOf('function openViewer(', start);
  assert.ok(start >= 0 && end > start, 'Story view handler must exist');
  const handler = js.slice(start, end);
  assert.match(handler, /await bounded\(client\(\)\.from\('story_views'\)[\s\S]*?if\(!isCurrent\(uid\)\)return;/);
  assert.ok(handler.indexOf('if(!isCurrent(uid))return;') < handler.indexOf('state.seen[story.id]=true;'), 'a stale session must not mutate the active account state');

  let activeUid = 'member-a';
  let resolveInsert;
  const pendingInsert = new Promise(resolve => { resolveInsert = resolve; });
  let renderCount = 0;
  const context = {
    bounded: () => pendingInsert,
    client: () => ({ from: () => ({ insert: () => ({}) }) }),
    isCurrent: uid => activeUid === uid,
    state: { seen: {} },
    groupFor: () => null,
    render: () => { renderCount += 1; },
    console: { warn: () => {} }
  };
  vm.runInNewContext(handler + '; globalThis.__markViewed = markViewed;', context);
  const pendingView = context.__markViewed({ id: 'story-1', author_id: 'owner-b' }, 'member-a');
  activeUid = 'member-b';
  resolveInsert({ error: null });
  await pendingView;

  assert.equal(context.state.seen['story-1'], undefined, 'the old account response must not mark a Story seen in the new account');
  assert.equal(renderCount, 0, 'the old account response must not re-render the new account UI');
});

test('Audience IDs stay private and interactions require actual Story visibility', () => {
  assert.ok(audiencePrivacy.includes('revoke select (audience_user_ids, excluded_user_ids)'));
  assert.ok(schema.includes('private.can_view_story'));
  assert.ok(interactionHardening.includes('not private.is_suspended((select auth.uid()))'));
  assert.ok(interactionHardening.includes('and private.can_view_story(story_id)'));
  assert.ok(interactionHardening.includes('story_views_insert_self'));
  assert.ok(interactionHardening.includes('story_reactions_insert_self'));
  assert.ok(mediaPathHardening.includes('storage.foldername(objects.name))[1] = s.owner_id::text'));
  assert.ok(mediaPathHardening.includes('media_path is null'));
});

test('Expiry cleanup is server-only and matches the deployed staging schema', () => {
  assert.ok(cleanup.includes('SUPABASE_SERVICE_ROLE_KEY'));
  assert.ok(cleanup.includes('verify_story_cleanup_secret'));
  assert.ok(cleanup.includes('x-malachite-story-cleanup'));
  assert.ok(cleanup.includes('.from("stories")'));
  assert.ok(cleanup.includes('.storage.from("story-media").remove(paths)'));
  assert.ok(!cleanup.includes('malachite_stories'));
  assert.ok(!cleanup.includes('malachite-stories'));
});

test('Public offers display the approved prices without enabling payments', () => {
  const publicPage = read('decouvrir.html');
  for (const price of ['2 $ / 30 jours', '1 $ / 7 jours', '0,40 $ / 30 jours', '0,75 $ / 7 jours', '2 $ / 30 jours', '5 $ / 90 jours']) assert.ok(publicPage.includes(price), price);
  assert.ok(publicPage.includes('Spotlight est inclus dans Premium'));
  assert.ok(publicPage.includes('Aucun paiement n\'est demandé sur cette page.'));
});

test('Stories styling remains isolated from existing message bubble and conversation selectors', () => {
  assert.ok(css.split('\\n').every(line => !line.trim() || line.trim().startsWith('/*') || line.includes('.mal-story') || line.includes('.mal-stories') || line.includes('@media') || line.includes('@keyframes')));
  assert.ok(!css.includes('body.mal-chat-mode .chat .m'));
});
