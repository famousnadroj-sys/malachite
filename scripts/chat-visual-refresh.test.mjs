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
  assert.match(worker, /const CACHE = "malachite-static-v310";/);
  assert.ok(worker.includes('./app-core.js?v=20261220-whatsapp-media-viewer-v3'));
});
