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
