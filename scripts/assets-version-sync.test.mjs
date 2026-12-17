import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8');
const html = read('index.html');
const worker = read('sw.js');
const validation = read('scripts/validate.mjs');
const liveSmoke = read('scripts/smoke-live-pages.mjs');
const artifactSmoke = read('scripts/smoke-deployed-site.mjs');

test('storage and avatar UI script URLs are versioned consistently in HTML and service worker', () => {
  for (const file of [
    './malachite-user-experience.js?v=20261217-storage-fallback-v1',
    './malachite-avatar-ui.js?v=20261217-storage-fallback-v1'
  ]) {
    assert.ok(html.includes(file), 'HTML missing ' + file);
    assert.ok(worker.includes(file), 'service worker missing ' + file);
    assert.ok(validation.includes(file), 'validation missing ' + file);
    assert.ok(artifactSmoke.includes(file.replace('./', '')), 'artifact smoke test missing ' + file);
  }
  assert.ok(liveSmoke.includes('malachite-user-experience.js?v=20261217-storage-fallback-v1'));
});

test('release cache marker is aligned across worker, validation and deployment smoke tests', () => {
  for (const [file, source] of [
    ['sw.js', worker],
    ['scripts/validate.mjs', validation],
    ['scripts/sw-cache-lookup.test.mjs', read('scripts/sw-cache-lookup.test.mjs')],
    ['scripts/smoke-live-pages.mjs', liveSmoke],
    ['scripts/smoke-deployed-site.mjs', artifactSmoke]
  ]) assert.ok(source.includes('malachite-static-v265'), file + ' has a stale release cache marker');
});
