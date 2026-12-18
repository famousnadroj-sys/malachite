import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync('malachite-premium-profiles.js', 'utf8');
const start = source.indexOf('function malProfileReadShouldRetry(error){');
const end = source.indexOf('\n window.malOpenProfile=async function', start);
assert.ok(start >= 0 && end > start, 'profile retry classifier must exist');
const helper = source.slice(start, end).trim();
const shouldRetry = vm.runInNewContext('(' + helper + ')', { Number, String });

test('profile viewer retries transient network and server errors', () => {
  assert.equal(shouldRetry({ status: 503 }), true);
  assert.equal(shouldRetry(new TypeError('Failed to fetch')), true);
  assert.equal(shouldRetry({ code: 'PGRST000' }), true);
});

test('profile viewer does not retry permission, validation or missing-row errors', () => {
  assert.equal(shouldRetry({ status: 403, code: '42501' }), false);
  assert.equal(shouldRetry({ status: 406, code: 'PGRST116' }), false);
  assert.equal(shouldRetry({ status: 400 }), false);
});

test('premium profile viewer renews a photo when its signed URL expires', () => {
  const renderStart = source.indexOf(' function renderPhoto(){');
  const renderEnd = source.indexOf('\n function malProfileReadShouldRetry', renderStart);
  assert.ok(renderStart >= 0 && renderEnd > renderStart, 'profile photo renderer must exist');
  const renderer = source.slice(renderStart, renderEnd);
  let refreshCalls = 0;
  const image = {};
  const count = { textContent: '' };
  const dots = { innerHTML: '' };
  const fallback = {};
  const sandbox = {
    activeIndex: 0,
    activeViewer: {
      _profile: { id: 'member-1', prenom: 'Membre', photoUrls: ['expired-signed-url'] },
      querySelector(selector) {
        return selector === '.mal-view-photo img' ? image :
          selector === '.mal-view-fallback' ? fallback :
          selector === '.mal-view-count' ? count : dots;
      },
      querySelectorAll() { return []; }
    },
    malRefreshProfilePhoto(img, userId, index) {
      refreshCalls++;
      assert.equal(img, image);
      assert.equal(userId, 'member-1');
      assert.equal(index, 0);
    }
  };
  vm.runInNewContext(renderer + '\nthis.renderPhoto = renderPhoto;', sandbox);
  sandbox.renderPhoto();
  assert.equal(image.src, 'expired-signed-url');
  assert.equal(typeof image.onerror, 'function');
  image.onerror();
  assert.equal(refreshCalls, 1, 'expired viewer photos must invoke the shared signed-URL recovery');
});
