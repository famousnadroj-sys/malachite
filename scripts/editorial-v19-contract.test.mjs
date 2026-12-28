import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8');
const css = read('malachite-refinement.css');
const worker = read('sw.js');
const v19Start = css.indexOf('/* v19 — narrative editorial finish across member surfaces.');
const v20Start = css.indexOf('/* v20 — visual polish only; preserves existing page structure and layout.', v19Start);
const layer = css.slice(v19Start, v20Start > v19Start ? v20Start : undefined);
const stylesheet = './' + read('index.html').match(/malachite-refinement[.]css[?]v=([^\"' ]+)/)?.[0];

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
  assert.ok(css.includes('body.mal-chat-mode main#v :is(h1,h2,h3,h4)'), 'shared polish may refine conversation typography');
  assert.ok(css.includes('body.mal-chat-inbox-mode main#v :is(h1,h2,h3,h4)'), 'shared polish may refine inbox typography');
  assert.doesNotMatch(layer, /body\.mal-chat-mode main#v \.card\s*\{[^}]*\b(?:padding|margin|border-radius|width|height|display)\s*:/,
    'shared polish must not change conversation card geometry');
  assert.ok(layer.includes('prefers-reduced-motion:reduce'), 'reduced motion must be respected');
  const hiddenRules = css.match(/[^{}]+\{[^{}]*display\s*:\s*none[^{}]*\}/g) || [];
  assert.ok(hiddenRules.some(rule => rule.includes('nav#nav:empty')),
    'the empty navigation shell must remain hidden');
  assert.match(css, /\.mal-share-row\{display:none!important\}/,
    'the replaced mobile share row must remain hidden on narrow screens');
  assert.ok(layer.length > 0, 'v19 editorial refinements must remain present');
  const share = read('malachite-share.js');
  assert.ok(share.includes('btn.id="mal-share-launcher"'), 'the compact mobile share row must be replaced by an accessible share launcher');
});

test('active refinement stylesheet and static cache are aligned across page and service-worker shells', () => {
  assert.ok(read('index.html').includes(stylesheet), 'index.html must load the current refinement stylesheet');
  assert.equal(worker.split(stylesheet).length-1, 2, 'both service-worker shells must precache the current v22 stylesheet');
  assert.match(worker, /const CACHE = "malachite-static-v\d+";/, 'static cache must be versioned');
});
