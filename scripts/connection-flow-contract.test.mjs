import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync('app-core.js', 'utf8');
const worker = readFileSync('sw.js', 'utf8');
const css = readFileSync('malachite-refinement.css', 'utf8');
const html = readFileSync('index.html', 'utf8');

test('the member journey clearly explains both ways to start a conversation', () => {
  assert.match(app, /Tu peux aimer un profil, écrire directement ou attendre un choix réciproque pour créer un Match\./);
  assert.match(app, /Écris directement depuis un profil, même sans Match/);
  assert.match(app, /Commence par un premier message depuis un profil/);
  assert.match(app, /Un Match apparaît lorsque chacun clique sur J’aime/);
  assert.match(app, /Un Match apparaît lorsque chacun clique sur J’aime/);
  assert.match(app, /Écris directement depuis un profil, même sans Match/);
  assert.match(app, /Commence par un premier message depuis un profil/);
  assert.match(html, /Écris directement depuis un profil, même sans Match/);
  assert.match(app, /accessibles après un Match réciproque/);
  assert.match(html, /accessibles après un Match réciproque/);
});

test('direct profile messaging remains available while calls remain Match-gated', () => {
  const talkStart = app.indexOf('function talk(');
  const talkEnd = app.indexOf('var ST=', talkStart);
  assert.ok(talkStart >= 0 && talkEnd > talkStart, 'profile messaging action must remain present');
  const talk = app.slice(talkStart, talkEnd);
  assert.match(talk, /openConv\(id\)/, 'the profile Write action must continue opening a conversation');
  const threadStart = app.indexOf('function thread()');
  const threadEnd = app.indexOf('var TH=', threadStart);
  const thread = app.slice(threadStart, threadEnd);
  assert.match(thread, /mal-chat-call-action/);
  assert.match(thread, /mutual&&!blockedCurrent/);
  assert.match(app, /function celebrate\(id\)/);
  assert.match(app, /Vous vous plaisez tous les deux/);
});

test('connection guide styling stays outside both Messages layouts and supports small screens', () => {
  const marker = '/* v20 — make the first steps into a conversation unmistakable. */';
  const layer = css.slice(css.lastIndexOf(marker));
  assert.ok(layer.length > 0);
  assert.match(layer, /body:not\(\.mal-chat-mode\):not\(\.mal-chat-inbox-mode\)/);
  assert.match(layer, /grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(layer, /@media\(max-width:560px\)/);
  assert.match(layer, /prefers-reduced-motion:reduce/);
  assert.match(worker, /const CACHE = "malachite-static-v4\d{2,}";/);
});
