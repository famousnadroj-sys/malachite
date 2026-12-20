import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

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
  assert.match(block, /malRememberProfilePhoto\('profile-photos\|'\+path,url,now\)/);
  assert.match(block, /p\.avatar\.imageUrl=url/);
  assert.match(block, /img\.dataset\.malAvatarRefreshAttempt===failedUrl/);
  assert.match(block, /img\.onload=function/);
});

test('fresh URLs are reused while expired, missing and avatar URLs are renewed', () => {
  const start = source.indexOf('function malDiscoveryPhotosNeedRefresh(uid)');
  const end = source.indexOf('\nfunction malRefreshDiscoveryPhotos(uid)', start);
  const helper = source.slice(start, end);
  const check = (profile, cache) => runInNewContext(
    helper + '\nmalDiscoveryPhotosNeedRefresh("me")',
    { profs: [profile], profilePhotoSignedCache: cache, malReadProfilePhotoCache: (key, now) => cache[key] && cache[key].expiresAt > now + 30000 ? cache[key] : null, storagePath: (_bucket, value) => value, Date: { now: () => 1000000 } }
  );
  const profile = { id: 'other', photos: ['member/photo.jpg'] };
  assert.equal(check(profile, { 'profile-photos|member/photo.jpg': { url: 'fresh', expiresAt: 1060000 } }), false);
  assert.equal(check(profile, { 'profile-photos|member/photo.jpg': { url: 'expired', expiresAt: 1010000 } }), true);
  assert.equal(check(profile, {}), true);
  assert.equal(check({ id: 'other', photos: ['https://images.example/photo.jpg'] }, {}), false);
  assert.equal(check({ id: 'other', photos: [], avatar: { type: 'humanforge-3d', imagePath: 'member/avatar.png' } }, {}), true);
});

test('expired profile-photo URLs renew on image failure and update the shared cache', () => {
  assert.match(source, /async function malRefreshProfilePhoto\(img,userId,index\)/);
  assert.match(source, /malRememberProfilePhoto\(bucket\+'[|]'\+path,url,now\)/);
  assert.match(source, /onerror="malRefreshProfilePhoto\(this,/);
  assert.match(source, /img\.onerror=function\(\).*malRefreshProfilePhoto/);
  assert.match(source, /img\.dataset\.malRefreshAttempt===failedUrl/);
  assert.match(source, /img\.src!==failedUrl/);
  assert.doesNotMatch(source, /malRefreshAttempts/);
});

test('the same image can renew a later distinct expired URL without retrying the same failed URL repeatedly', async () => {
  const start = source.indexOf('async function malRefreshProfilePhoto(img,userId,index){');
  const end = source.indexOf('\nasync function resolveProfilePhotos', start);
  assert.ok(start >= 0 && end > start, 'profile photo refresh helper must exist');
  const helper = source.slice(start, end);
  const urls = ['signed-url-2', 'signed-url-3'];
  const profile = { id: 'member-1', photos: ['member/photo.jpg'] };
  const sandbox = {
    mine: null,
    profs: [profile],
    storagePath: (_bucket, value) => value,
    signedUrl: async () => urls.shift(),
    profilePhotoSignedCache: {}, malRememberProfilePhoto: (key,url,now) => { sandbox.profilePhotoSignedCache[key] = {url,expiresAt:now+3300000}; },
    Date,
    Array,
    String,
    Promise,
    console
  };
  runInNewContext(helper + '\nthis.refreshPhoto = malRefreshProfilePhoto;', sandbox);
  const img = { src: 'signed-url-1', dataset: {} };
  await sandbox.refreshPhoto(img, 'member-1', 0);
  assert.equal(img.src, 'signed-url-2');
  img.onload();
  await sandbox.refreshPhoto(img, 'member-1', 0);
  assert.equal(img.src, 'signed-url-3');
  assert.equal(urls.length, 0);
  assert.equal(img.dataset.malRefreshAttempt, 'signed-url-3');
});

test('a failed replacement photo URL is not refreshed repeatedly', async () => {
  const start = source.indexOf('async function malRefreshProfilePhoto(img,userId,index){');
  const end = source.indexOf('\nasync function resolveProfilePhotos', start);
  const helper = source.slice(start, end);
  const profile = { id: 'member-1', photos: ['member/photo.jpg'] };
  let calls = 0;
  const sandbox = { mine: null, profs: [profile], storagePath: (_bucket, value) => value, signedUrl: async () => { calls++; return 'replacement-url'; }, profilePhotoSignedCache: {}, malRememberProfilePhoto: (key,url,now) => { sandbox.profilePhotoSignedCache[key] = {url,expiresAt:now+3300000}; }, Date, Array, String, Promise, console };
  runInNewContext(helper + '\nthis.refreshPhoto = malRefreshProfilePhoto;', sandbox);
  const img = { src: 'expired-url', dataset: {} };
  await sandbox.refreshPhoto(img, 'member-1', 0);
  assert.equal(img.src, 'replacement-url');
  await sandbox.refreshPhoto(img, 'member-1', 0);
  assert.equal(calls, 1);
});

test('a failed replacement avatar URL is not refreshed repeatedly', async () => {
  const start = source.indexOf('async function malRefreshAvatar(img,userId){');
  const end = source.indexOf('var profilePhotoSignedCache', start);
  const helper = source.slice(start, end);
  const profile = { id: 'member-1', avatar: { imagePath: 'member/avatar.png' } };
  let calls = 0;
  const sandbox = { mine: null, profs: [profile], signedUrl: async () => { calls++; return 'replacement-avatar-url'; }, profilePhotoSignedCache: {}, malRememberProfilePhoto: (key,url,now) => { sandbox.profilePhotoSignedCache[key] = {url,expiresAt:now+3300000}; }, Date, Array, String, Promise, console };
  runInNewContext(helper + '\nthis.refreshAvatar = malRefreshAvatar;', sandbox);
  const img = { src: 'expired-avatar-url', dataset: {} };
  await sandbox.refreshAvatar(img, 'member-1');
  assert.equal(img.src, 'replacement-avatar-url');
  await sandbox.refreshAvatar(img, 'member-1');
  assert.equal(calls, 1);
});


test('profile photo URLs are cached in the active tab session and cleared on sign-out', () => {
  assert.match(source, /MAL_PROFILE_PHOTO_CACHE_PREFIX='malachite:profile-photo-url:v1:'/);
  assert.match(source, /sessionStorage\.setItem\(MAL_PROFILE_PHOTO_CACHE_PREFIX\+key,JSON\.stringify\(cached\)\)/);
  assert.match(source, /function malClearProfilePhotoCache\(\)/);
  assert.match(source, /function malTeardownMemberRuntime\(\)\{\s*if\(typeof malClearProfilePhotoCache==='function'\)malClearProfilePhotoCache\(\)/);
});

test('the immersive profile hero displays the saved 3D avatar when selected', () => {
  assert.match(source, /hero=a\.type==='humanforge-3d'&&a\.imageUrl\?/);
  assert.match(source, /onerror="malRefreshAvatar\(this,/);
});
