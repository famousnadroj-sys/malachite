import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('app-core.js', 'utf8');

test('discovery refreshes signed profile photos after their cached URLs expire', () => {
  assert.match(source, /function malDiscoveryPhotosNeedRefresh\(uid\)/);
  assert.match(source, /cached\.expiresAt<=refreshBefore/);
  assert.match(source, /if\(malDiscoveryExtrasReadyFor===uid\)\{\s*if\(!malDiscoveryPhotosNeedRefresh\(uid\)\)return Promise\.resolve\(\);\s*return malRefreshDiscoveryPhotos\(uid\);/);
  assert.match(source, /function malRefreshDiscoveryPhotos\(uid\)[\s\S]*?resolveProfilePhotosBatch\(otherProfiles\)/);
  assert.match(source, /malDiscoveryPhotoRefreshPromise&&malDiscoveryPhotoRefreshUid===uid/);
});

test('renewed 3D avatar URLs update the shared signed-URL cache', () => {
  const start = source.indexOf('async function malRefreshAvatar');
  const end = source.indexOf('var profilePhotoSignedCache', start);
  const block = source.slice(start, end);
  assert.match(block, /profilePhotoSignedCache\['profile-photos\|'\+path\]=\{url:url,expiresAt:now\+3500000\}/);
  assert.match(block, /p\.avatar\.imageUrl=url;img\.src=url/);
});
