import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const worker = readFileSync('sw.js', 'utf8');
const app = readFileSync('app-core.js', 'utf8');
const refinement = readFileSync('malachite-refinement.css', 'utf8');

test('chat UI has one authoritative mobile style and no conflicting legacy skins', () => {
  const marker = '<style id="mal-chat-unified-v1">';
  assert.ok(html.includes(marker));
  assert.equal((html.match(/id="mal-chat-unified-v1"/g) || []).length, 1);
  for (const legacy of [
    'mal-chat-bubble-refinement-v2',
    'mal-chat-media-layout-v3',
    'mal-chat-visual-refresh-v1',
    'mal-chat-media-explicit-classes-v1',
    'mal-chat-bubble-refinement-v1',
    'mal-chat-bubble-refinement-v3'
  ]) assert.ok(!html.includes(legacy), legacy + ' must not remain in the cascade');
  const style = html.slice(html.indexOf(marker));
  assert.ok(style.includes('body.mal-chat-mode #v #msgs>.m.in'));
  assert.ok(style.includes('body.mal-chat-mode #v #msgs>.m.out'));
  assert.ok(style.includes('@media(max-width:420px)'));
  assert.ok(style.includes('prefers-reduced-motion:reduce'));
  const finalVisual = '<style id="malachite-final-visual-system-v23">';
  assert.ok(html.includes(finalVisual), 'the final visual system must be present');
  assert.ok(html.lastIndexOf(marker) < html.lastIndexOf(finalVisual), 'the final visual system must load after the authoritative chat stylesheet');
  assert.equal(html.lastIndexOf(finalVisual), html.lastIndexOf('<style'), 'the final visual system must be the last stylesheet');
  assert.ok(style.includes('.mal-chat-push-prompt'));
  assert.ok(!style.includes(':has('), 'mobile layout must use explicit media classes');
});

test('image, video, audio and document messages retain visible, usable media', () => {
  assert.ok(app.includes('class="pic"'));
  assert.ok(app.includes('class="chat-video-card"'));
  assert.ok(app.includes('controls playsinline preload="metadata"'));
  assert.ok(app.includes('class="chat-audio-card"'));
  assert.ok(app.includes("var mediaClass=m.media_type=='image'?'media-image'"));
  assert.ok(app.includes("m.media_type=='video'?'media-video'"));
  assert.ok(app.includes("m.media_type=='audio'?'media-audio'"));
  assert.ok(app.includes("m.media_type=='document'?'media-document'"));
  assert.ok(app.includes("(mediaClass?' '+mediaClass:'')"));
  const style = html.slice(html.indexOf('<style id="mal-chat-unified-v1">'));
  assert.ok(style.includes('object-fit:contain!important'));
  assert.ok(style.includes('.chat-media-actions button'));
  assert.ok(style.includes('.chat-audio-card'));
});

test('unread inbox indicators stay synchronized when opening and paging conversations', () => {
  assert.ok(app.includes('function malMergeInboxMessages(rows,uid)'));
  assert.ok(app.includes('malMergeInboxMessages(messageRows,uid);updNav();'));
  assert.ok(app.includes('malMergeInboxMessages(incoming,uid);updNav();'));
  assert.ok(app.includes('class="mal-unread-dot"'));
  assert.ok(html.includes('<style id="mal-chat-inbox-indicators-v1">'));
  assert.ok(html.includes('nav#nav button .bd'));
});

test('service worker cache is advanced so mobile clients receive the consolidated skin', () => {
  assert.match(worker, /const CACHE = "malachite-static-v\d+";/);
  assert.ok(worker.includes('./app-core.js?v=20261227-staging-safety-hardening-v5'));
});

test('mobile inbox remains vertically scrollable with visible filters and a compact alert action', () => {
  assert.ok(refinement.includes('html:has(body.mal-chat-inbox-mode)'));
  assert.ok(refinement.includes('body.mal-chat-inbox-mode main#v'));
  assert.ok(refinement.includes('overflow-y:auto!important'));
  assert.ok(refinement.includes('body.mal-chat-inbox-mode .mal-chat-list-filters'));
  assert.ok(refinement.includes('color:#674052!important'));
  assert.ok(refinement.includes('body.mal-chat-inbox-mode .mal-chat-push-prompt button'));
  assert.ok(refinement.includes('max-width:132px!important'));
});

test('navigation fits narrow mobile screens and each main tab has a short guide', () => {
  const css = readFileSync('malachite-stories.css', 'utf8');
  assert.ok(css.includes('nav#nav{'));
  assert.ok(css.includes('overflow-x:hidden!important'));
  assert.ok(css.includes('flex:1 1 0!important'));
  assert.ok(css.includes('.mal-section-intro'));
  assert.ok(app.includes('function malSectionIntro(key)'));
  for (const key of ['home','match','search','chat','calls','rdv','offres','me','adm']) {
    assert.ok(app.includes(key+':['), 'missing section guide: '+key);
  }
});

test('chat detail actions use a consistent outline icon set', () => {
  const start = app.indexOf('<section class="mal-chat-details">');
  const end = app.indexOf('</section>', start);
  const menu = start >= 0 && end > start ? app.slice(start, end) : '';
  assert.ok(menu.includes('<svg viewBox="0 0 24 24"'));
  assert.ok(menu.includes('Voir le profil'));
  assert.ok(menu.includes('Fond de discussion'));
  assert.ok(menu.includes('Bloquer / débloquer'));
  assert.ok(menu.includes('Activer les alertes d’appel'));
  assert.ok(!/[👤🎨🚫🔔]/u.test(menu), 'chat details should not mix emoji and outline icons');
});
