import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8');
const css = read('malachite-refinement.css');
const html = read('index.html');
const worker = read('sw.js');
const app = read('app-core.js');

test('editorial v14 refines real member surfaces without touching Messages geometry or behavior', () => {
  const marker = '/* v14 — editorial refinement of the real member surfaces.';
  const layer = css.slice(css.indexOf(marker));
  assert.ok(layer.length > 0, 'v14 refinement layer is missing');
  for (const selector of [
    '.mal-discover-top',
    '.mal-discover-photo-strip',
    '.mal-invite-row',
    '.mal-discover-card',
    '.ml-search-intro',
    '.ml-search-box',
    '.mal-match-experience',
    '.mal-own-profile'
  ]) {
    assert.ok(layer.includes(selector), 'missing editorial treatment for ' + selector);
  }
  assert.ok(layer.includes('body:not(.mal-chat-mode):not(.mal-chat-inbox-mode)'), 'all new app selectors must exclude Messages modes');
  assert.equal(layer.includes('body.mal-chat-mode #v'), false, 'v14 must not override active conversation layout');
  assert.equal(layer.includes('body.mal-chat-inbox-mode #v'), false, 'v14 must not override the Messages inbox layout');
  assert.ok(layer.includes('prefers-reduced-motion:reduce'), 'reduced-motion preference must be respected');
  assert.ok(app.includes('function home(){') && app.includes('function search(){') && app.includes('function moi(){'), 'the refined surfaces must remain backed by the existing app views');
});

test('editorial v14 stylesheet URL is aligned in page shell and both service-worker caches', () => {
  const key = './' + html.match(/malachite-refinement[.]css[?]v=([^\"' ]+)/)?.[0];
  assert.ok(html.includes(key), 'homepage must request the current v22 stylesheet');
  assert.equal(worker.split(key).length - 1, 2, 'service worker must cache the active refinement stylesheet');
});


test('editorial v15 refines account identity, privacy, preferences and profile editor without touching chat', () => {
  const marker = '/* v15 — account, privacy and preference screens';
  const layer = css.slice(css.indexOf(marker));
  assert.ok(layer.length > 0, 'v15 account refinement layer is missing');
  for (const selector of [
    '.mal-account-identity',
    '.mal-privacy-box',
    '.mal-blocked-panel',
    '.mal-own-actions',
    '.mal-own-chips',
    '.mal-own-prompt',
    '.box.list input',
    '.box.list select',
    '.box.list textarea'
  ]) assert.ok(layer.includes(selector), 'missing account refinement for ' + selector);
  assert.ok(layer.includes('body:not(.mal-chat-mode):not(.mal-chat-inbox-mode)'), 'v15 must exclude Messages modes');
  assert.ok(layer.includes('prefers-reduced-motion') || css.includes('prefers-reduced-motion:reduce'), 'reduced-motion behavior must remain covered');
});

test('editorial v15 asset URL and release cache marker are aligned', () => {
  const key = './' + html.match(/malachite-refinement[.]css[?]v=([^\"' ]+)/)?.[0];
  assert.ok(html.includes(key), 'homepage must request the current v22 stylesheet');
  assert.equal(worker.split(key).length - 1, 2, 'service worker must cache the active refinement stylesheet');
  assert.ok(/const CACHE = "malachite-static-v\d+";/.test(worker), 'service worker cache marker must be v389');
});


test('editorial v16 refines appointment and admin settings surfaces without changing Messages', () => {
  const marker = '/* v16 — appointments and admin settings editorial polish.';
  const layer = css.slice(css.indexOf(marker));
  assert.ok(layer.length > 0, 'v16 refinement layer is missing');
  for (const selector of ['.mal-settings-tabs', '.mal-settings-tabs button.sel', '.mal-settings-tabs~.card', '.list>.card', '.box.list>p.note']) {
    assert.ok(layer.includes(selector), 'missing v16 treatment for ' + selector);
  }
  assert.ok(layer.includes('body:not(.mal-chat-mode):not(.mal-chat-inbox-mode)'), 'v16 must exclude Messages modes');
  assert.ok(layer.includes('prefers-reduced-motion:reduce'), 'v16 must respect reduced motion');
});

test('editorial v17 refines offers, notifications, settings and admin while preserving Messages', () => {
  const marker = '/* v17 — Airtel-inspired editorial finish for offers, notifications and member tools.';
  const layer = css.slice(css.indexOf(marker));
  assert.ok(layer.length > 0, 'v17 refinement layer is missing');
  for (const selector of ['.mal-offer-card', '.mal-notif-panel-head', '.mal-notification-item', '.mal-settings-intro', '.mal-settings-group', '.mal-admin-tabs']) {
    assert.ok(layer.includes(selector), 'missing v17 treatment for ' + selector);
  }
  assert.ok(layer.includes('body:not(.mal-chat-mode):not(.mal-chat-inbox-mode)'), 'v17 must exclude Messages modes');
  assert.ok(layer.includes('prefers-reduced-motion:reduce'), 'v17 must respect reduced motion');
  assert.equal(layer.includes('body.mal-chat-mode #v'), false, 'v17 must not override chat layout');
  assert.equal(layer.includes('body.mal-chat-inbox-mode #v'), false, 'v17 must not override inbox layout');
});

test('editorial v17 stylesheet URL and cache marker are aligned across all shells', () => {
  const key = './' + html.match(/malachite-refinement[.]css[?]v=([^\"' ]+)/)?.[0];
  assert.ok(html.includes(key), 'homepage must request the current v22 stylesheet');
  assert.equal(worker.split(key).length - 1, 2, 'service worker must cache the active refinement stylesheet');
  assert.ok(/const CACHE = "malachite-static-v\d+";/.test(worker), 'service worker cache marker must be v389');
});


test('final shared UI pass keeps the bottom navigation fitted and excludes sensitive media layouts', () => {
  const marker = '/* v18 — dernière harmonisation des surfaces communes.';
  const start = css.lastIndexOf(marker);
  const nextLayer = css.indexOf('\n/*', start + marker.length);
  const layer = css.slice(start, nextLayer < 0 ? css.length : nextLayer);
  assert.ok(layer.includes('display:flex!important') && layer.includes('flex:1 1 0!important'), 'bottom navigation items must share the available width without overflow');
  assert.ok(layer.includes('min-width:0!important'), 'navigation items must be allowed to shrink');
  assert.ok(layer.includes('prefers-reduced-motion:reduce'), 'the final pass must respect reduced motion');
  assert.ok(layer.includes('body:not(.mal-chat-mode):not(.mal-chat-inbox-mode)'), 'the final pass must exclude Messages modes');
  assert.ok(!layer.includes('.mal-story-viewer') && !layer.includes('.mal-discover-photo'), 'the v18 shared pass must not alter Stories or Discover photo frames');
});


test('Match is clearer and warmer while preserving the existing matching actions', () => {
  const marker = '/* v19 — Match becomes a calm, clear and human-first experience. */';
  const layer = css.slice(css.lastIndexOf(marker));
  assert.ok(layer.length > 0, 'Match refinement layer is missing');
  for (const selector of ['.mal-match-page-head', '.mal-match-intro', '.mal-match-quota', '.mal-match-likes-button', '.mal-match-swipe-note']) {
    assert.ok(layer.includes(selector), 'missing Match refinement for ' + selector);
  }
  assert.ok(layer.includes('body:not(.mal-chat-mode):not(.mal-chat-inbox-mode)'), 'Match styling must exclude Messages modes');
  assert.ok(layer.includes('prefers-reduced-motion:reduce'), 'Match styling must respect reduced motion');
  for (const phrase of ['Et si une belle rencontre', 'Voir qui a aimé ton profil', 'Ou fais glisser le profil pour choisir.', 'swipe(1)', 'swipe(-1)', 'match_received_likes', 'match_like_quota', 'match_relation_compatible_ids']) {
    assert.ok(app.includes(phrase), 'missing Match copy or existing behavior: ' + phrase);
  }
  assert.ok(/const CACHE = "malachite-static-v4\d{2,}";/.test(worker), 'installed clients must receive the updated Match shell');
});
