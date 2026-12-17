import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('malachite-user-experience.js', 'utf8');

function section(start, end) {
  const from = source.indexOf(start);
  const to = source.indexOf(end, from);
  assert.ok(from >= 0 && to > from, 'expected notification lifecycle function is present');
  return source.slice(from, to);
}

test('markRead ignores a late response after the initiating account changes', () => {
  const fn = section('async function markRead(id) {', 'async function openNotification(id) {');
  assert.match(fn, /\.eq\('user_id', user\.id\)/);
  assert.match(fn, /await malRequestResult\(window\.sb\.from\('user_notifications'\)[\s\S]*?if\s*\(!currentUser\(\) \|\| currentUser\(\)\.id !== user\.id\) return;[\s\S]*?if \(result\.error\) \{[\s\S]*?row\.read_at = null/);
});

test('markAllRead cannot repaint the next account with the previous account result', () => {
  const fn = section('async function markAllRead() {', 'async function publishAnnouncement() {');
  assert.match(fn, /\.eq\('user_id', user\.id\)/);
  assert.match(fn, /await malRequestResult\(window\.sb\.from\('user_notifications'\)[\s\S]*?if\s*\(!currentUser\(\) \|\| currentUser\(\)\.id !== user\.id\) return;[\s\S]*?inbox\.rows\.forEach/);
});

test('notification actions fetch and execute only for the initiating account', () => {
  const fn = section('async function openNotification(id) {', 'async function markAllRead() {');
  assert.match(fn, /var user = currentUser\(\);[\s\S]*?inbox\.loadedUserId === user\.id/);
  assert.match(fn, /\.eq\('id', id\)\.eq\('user_id', user\.id\)/);
  assert.match(fn, /await malRequestResult\(window\.sb\.from\('user_notifications'\)[\s\S]*?if \(!currentUser\(\) \|\| currentUser\(\)\.id !== user\.id\) return;[\s\S]*?markRead\(id\)/);
});
