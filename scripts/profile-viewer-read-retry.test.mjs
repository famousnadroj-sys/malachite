import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync('malachite-premium-profiles.js', 'utf8');
const start = source.indexOf('function malProfileReadShouldRetry(error){');
const end = source.indexOf('\n window.malOpenProfile=async function', start);
assert.ok(start >= 0 && end > start, 'profile retry classifier must exist');
const helper = source.slice(start, end).trim();
const helperContext = { Number, String };
vm.runInNewContext(helper + '\nthis.shouldRetry=malProfileReadShouldRetry;this.isDefinitive=malProfileReadIsDefinitiveAccessFailure;', helperContext);
const shouldRetry = helperContext.shouldRetry;
const isDefinitive = helperContext.isDefinitive;

test('profile viewer retries transient network and server errors', () => {
  assert.equal(shouldRetry({ status: 503 }), true);
  assert.equal(shouldRetry(new TypeError('Failed to fetch')), true);
  assert.equal(shouldRetry({ code: 'PGRST000' }), true);
});

test('profile viewer distinguishes explicit access denial from temporary request failures', () => {
  assert.equal(isDefinitive({ status: 401 }), true);
  assert.equal(isDefinitive({ status: 403, code: '42501' }), true);
  assert.equal(isDefinitive({ code: 'PGRST116' }), true);
  assert.equal(isDefinitive({ status: 503 }), false);
  assert.equal(isDefinitive({ status: 404 }), false);
  assert.equal(isDefinitive(new TypeError('Failed to fetch')), false);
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

test('a profile hidden by a fresh read is removed from the local cache before rendering', () => {
  const start = source.indexOf(' function malMakeUnavailableProfile(id,profiles){');
  const end = source.indexOf('\n function malProfileReadShouldRetry', start);
  assert.ok(start >= 0 && end > start, 'unavailable-profile cache invalidation helper must exist');
  const helper = source.slice(start, end).trim();
  const makeUnavailable = vm.runInNewContext('(' + helper + ')', { Array });
  const profiles = [
    { id: 'member-1', prenom: 'Ancienne fiche', profile_private: false, bio: 'Ancienne donnée publique' },
    { id: 'member-2', prenom: 'Autre membre' }
  ];
  const unavailable = makeUnavailable('member-1', profiles);
  assert.equal(profiles.some(profile => profile.id === 'member-1'), false, 'stale profile must be purged from the local cache');
  assert.equal(profiles.length, 1);
  assert.equal(profiles[0].id, 'member-2');
  assert.equal(unavailable._profileUnavailable, true);
  assert.equal(unavailable.photoUrls.length, 0);
  assert.equal(unavailable.photos.length, 0);
  assert.equal(unavailable.bio.includes('confidentialité'), true);
});

test('profile viewer fails closed when a fresh read is denied or returns no row', () => {
  const start = source.indexOf('window.malOpenProfile=async function(id,startIndex){');
  const end = source.indexOf("document.addEventListener('click',function(e){", start);
  assert.ok(start >= 0 && end > start, 'premium profile viewer must exist');
  const viewer = source.slice(start, end);
  assert.match(viewer, /malProfileReadIsDefinitiveAccessFailure\(fresh\.error\)/);
  assert.match(viewer, /Lecture temporairement impossible ; conservation de la fiche en cache/);
  assert.match(viewer, /if\(!p\)\{\s*console\.warn\('Lecture temporairement impossible et aucune fiche en cache'/);
  assert.match(viewer, /else\{\s*console\.warn\('Aucune fiche de profil accessible ; retrait de la copie locale'/);
  assert.match(viewer, /else if\(!p\)\{\s*alert\('Connexion momentanément indisponible/);
});
