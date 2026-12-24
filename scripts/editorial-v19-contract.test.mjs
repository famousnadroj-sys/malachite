import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8');
const css = read('malachite-refinement.css');
const worker = read('sw.js');
const layer = css.slice(css.indexOf('/* v19 — narrative editorial finish across member surfaces.'));
const stylesheet = './malachite-refinement.css?v=20261224-editorial-v19';

test('v19 refines the existing member pages with CSS only and preserves Malachite surfaces', () => {
  assert.ok(layer.length > 0, 'v19 layer is missing');
  for (const selector of [
    '.mal-section-intro', '.mal-discover-top', '.mal-discover-photo-strip',
    '.mal-invite-row', '.mal-discover-card', '.ml-search-intro',
    '.ml-search-box', '.mal-match-experience', '.mal-own-profile',
    '.mal-empty-state', '.mal-settings-intro', '.mal-settings-group'
  ]) assert.ok(layer.includes(selector), 'missing v19 visual treatment: '+selector);
  assert.ok(layer.includes('body:not(.mal-chat-mode):not(.mal-chat-inbox-mode)'),
    'all member-page refinements must exclude Messages');
  assert.equal(layer.includes('body.mal-chat-mode'), false, 'v19 must not target active conversations');
  assert.equal(layer.includes('body.mal-chat-inbox-mode'), false, 'v19 must not target the inbox');
  assert.ok(layer.includes('prefers-reduced-motion:reduce'), 'reduced motion must be respected');
  assert.equal(layer.includes('display:none'), false, 'v19 must not hide any existing UI');
  assert.equal(layer.includes('pointer-events:none'), false, 'v19 must not disable existing controls');
});

test('v19 stylesheet and static cache are aligned across every app shell', () => {
  for (const path of ['index.html','avatar-builder.html','decouvrir.html','upload-campaign-videos.html']) {
    assert.ok(read(path).includes(stylesheet), path+' must load the v19 stylesheet');
  }
  assert.equal(worker.split(stylesheet).length-1, 2, 'both service-worker shells must precache v19');
  assert.ok(worker.includes('const CACHE = "malachite-static-v358";'), 'static cache must advance to v358');
});
