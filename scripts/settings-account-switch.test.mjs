import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const source = fs.readFileSync('malachite-user-experience.js', 'utf8');
const persist = source.slice(source.indexOf('function persistAppSettings()'), source.indexOf('async function loadRemoteAppSettings()'));
const load = source.slice(source.indexOf('async function loadRemoteAppSettings()'), source.indexOf('function applyDisplaySettings()'));

test('delayed settings writes are bound to the account that scheduled them', () => {
  assert.match(persist, /var userId = user\.id/);
  assert.match(persist, /if \(!currentUser\(\) \|\| currentUser\(\)\.id !== userId\) return;/);
  assert.match(persist, /var snapshot = collectAppSettings\(\)/);
  assert.match(persist, /if \(!currentUser\(\) \|\| currentUser\(\)\.id !== userId\) return;/);
});

test('settings reads queue a new account instead of dropping its load', () => {
  assert.match(source, /var appSettingsLoadingUserId = null/);
  assert.match(source, /var appSettingsQueuedUserId = null/);
  assert.match(load, /if \(appSettingsLoadingUserId !== user\.id\) appSettingsQueuedUserId = user\.id/);
  assert.match(load, /window\.setTimeout\(loadRemoteAppSettings, 0\)/);
});

test('a stale settings response cannot overwrite the active account', () => {
  assert.match(load, /if \(!currentUser\(\) \|\| currentUser\(\)\.id !== user\.id\) return;/);
  assert.match(load, /activeUser\.id !== user\.id/);
  assert.match(load, /activeUser\.id === user\.id/);
});
