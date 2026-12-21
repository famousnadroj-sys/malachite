import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const worker = readFileSync('sw.js', 'utf8');
const app = readFileSync('app-core.js', 'utf8');

test('chat visual refresh ships as the final scoped mobile chat style', () => {
  const marker = '<style id="mal-chat-visual-refresh-v1">';
  assert.ok(html.includes(marker));
  assert.ok(html.lastIndexOf(marker) > html.lastIndexOf('mal-chat-media-layout-v3'));
  assert.ok(html.includes('body.mal-chat-mode main#v #msgs>.m.in'));
  assert.ok(html.includes('body.mal-chat-mode main#v #msgs>.m.out'));
  assert.ok(html.includes('@media(max-width:420px)'));
});

test('chat media keeps full image visibility, inline video controls and usable audio controls', () => {
  assert.ok(app.includes('class="pic"'));
  assert.ok(app.includes('class="chat-video-card"'));
  assert.ok(app.includes('controls playsinline preload="metadata"'));
  assert.ok(app.includes('class="chat-audio-card"'));
  assert.ok(html.includes('object-fit:contain!important'));
  assert.ok(html.includes('chat-media-actions button'));
  assert.ok(html.includes('chat-audio-card .aud'));
});

test('visual refresh advances the installed shell cache', () => {
  assert.match(worker, /const CACHE = "malachite-static-v318";/);
  assert.ok(app.includes("var mediaClass=m.media_type=='image'?'media-image'"), 'image messages must receive an explicit media class');
  assert.ok(app.includes("m.media_type=='video'?'media-video'"), 'video messages must receive an explicit media class');
  assert.ok(app.includes("m.media_type=='audio'?'media-audio'"), 'audio messages must receive an explicit media class');
  assert.ok(app.includes("m.media_type=='document'?'media-document'"), 'document messages must receive an explicit media class');
  assert.ok(app.includes("(mediaClass?' '+mediaClass:'')"), 'the message wrapper must carry its media class');
  const explicitStyle = html.slice(html.lastIndexOf('<style id="mal-chat-media-explicit-classes-v1">'));
  assert.ok(explicitStyle.includes('.m.media-image') && explicitStyle.includes('.m.media-video'));
  assert.ok(!explicitStyle.includes(':has('), 'new media layout must not depend on :has()');
  assert.ok(worker.includes('./app-core.js?v=20261221-chat-unread-read-watermark-v2'));
});

test('WhatsApp-inspired bubble refinement is the final chat skin and preserves reduced-motion/mobile rules', () => {
  const style = html.slice(html.lastIndexOf('<style id="mal-chat-bubble-refinement-v3">'));
  assert.ok(style.includes('body.mal-chat-mode #v #msgs>.m.in'));
  assert.ok(style.includes('body.mal-chat-mode #v #msgs>.m.out'));
  assert.ok(!/#msgs\\s+\\.m/.test(style), 'bubble skin must target only direct message children');
  assert.ok(style.includes('.mal-chat-push-prompt'));
  assert.ok(style.includes('media-image') && style.includes('media-video'));
  assert.ok(style.includes('@media(max-width:380px)'));
  assert.ok(style.includes('prefers-reduced-motion:reduce'));
  assert.ok(!style.includes(':has('), 'the final bubble skin must not rely on :has()');
  assert.ok(style.indexOf('</style>') > style.indexOf('mal-chat-bubble-refinement-v1'));
});

test('unread inbox indicators stay synchronized when opening and paging the conversation list', () => {
  assert.ok(app.includes('function malMergeInboxMessages(rows,uid)'));
  assert.ok(app.includes('malMergeInboxMessages(messageRows,uid);updNav();'));
  assert.ok(app.includes('malMergeInboxMessages(incoming,uid);updNav();'));
  assert.ok(app.includes('class="mal-unread-dot"'));
  assert.ok(html.includes('<style id="mal-chat-inbox-indicators-v1">'));
  assert.ok(html.includes('app-core.js?v=20261221-chat-unread-read-watermark-v2'));
  assert.ok(html.includes('nav#nav button .bd'));
  assert.ok(worker.includes('malachite-static-v318'));
  assert.ok(worker.includes('app-core.js?v=20261221-chat-unread-read-watermark-v2'));
});
