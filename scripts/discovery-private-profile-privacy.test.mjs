import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const core = readFileSync('app-core.js', 'utf8');
const premium = readFileSync('malachite-premium-profiles.js', 'utf8');

const avatarStart = core.indexOf('function av(p){');
const cardStart = core.indexOf('function card(p){');
const cardEnd = core.indexOf('\nasync function rep', cardStart);
const discoverStart = core.indexOf('function discoverCard(p){');
const discoverEnd = core.indexOf('\nfunction home(){', discoverStart);
assert.ok(avatarStart >= 0 && cardStart > avatarStart, 'avatar and card renderers must exist');
assert.ok(cardEnd > cardStart && discoverEnd > discoverStart, 'profile card renderers must exist');
const avatar = core.slice(avatarStart, cardStart);
const card = core.slice(cardStart, cardEnd);
const discover = core.slice(discoverStart, discoverEnd);

test('private profiles never expose online presence in Découvrir', () => {
  assert.match(discover, /locked=!!p\.profile_private/);
  assert.match(discover, /!locked&&online\(p\)/);
});

test('private profiles do not render cached photos or image avatars in profile cards', () => {
  assert.match(avatar, /privateProfile=!!\(p&&p\.profile_private\)/);
  assert.match(avatar, /u=privateProfile\?null/);
  assert.match(avatar, /a=privateProfile\?null/);
  assert.match(card, /locked=!!p\.profile_private,photos=locked\?\[\]/);
  assert.match(card, /var cover=!locked&&p\.avatar/);
  assert.match(discover, /photos=locked\?\[\]/);
  assert.match(discover, /avatarCover=!locked/);
  assert.match(discover, /coverContent=locked\?/);
});

test('private profile viewer clears stale signed photo URLs and avatars before rendering', () => {
  const viewerStart = premium.indexOf('window.malOpenProfile=async function');
  const privateStart = premium.indexOf('if(p.profile_private){', viewerStart);
  const privateEnd = premium.indexOf('var photos=(p.photoUrls||[]).filter(Boolean);', privateStart);
  assert.ok(viewerStart >= 0 && privateStart > viewerStart && privateEnd > privateStart, 'private viewer branch must exist');
  const privateBranch = premium.slice(privateStart, privateEnd);
  assert.match(privateBranch, /p=Object\.assign\(\{\},p,\{photoUrls:\[\],photos:\[\],avatar:\{\}\}\)/);
});

test('private profiles skip signed-photo resolution before the private viewer renders', () => {
  const viewerStart = premium.indexOf('window.malOpenProfile=async function');
  const privateClear = premium.indexOf('if(p&&p.profile_private)p=Object.assign', viewerStart);
  const photoResolve = premium.indexOf('if(p&&!p.profile_private&&typeof resolveProfilePhotos', viewerStart);
  const privateBranch = premium.indexOf('if(p.profile_private){', viewerStart);
  assert.ok(viewerStart >= 0 && privateClear > viewerStart, 'private data must be cleared before photo processing');
  assert.ok(photoResolve > privateClear && privateBranch > photoResolve, 'private profiles must skip photo signing before the private viewer renders');
  assert.match(premium.slice(photoResolve, privateBranch), /!p\.profile_private/);
});

test('private profiles cannot be inferred through online, verified or photo search filters', () => {
  const start = core.indexOf('function res(){');
  const end = core.indexOf('\nfunction row(p)', start);
  assert.ok(start >= 0 && end > start, 'profile search renderer must exist');
  const search = core.slice(start, end);
  assert.match(search, /Q\.on&&\(p\.profile_private\|\|!online\(p\)\)/);
  assert.match(search, /Q\.ver&&\(p\.profile_private\|\|!\(\(st\[p\.id\]\|\|\{\}\)\.verified_active\)\)/);
  assert.match(search, /Q\.ph&&\(p\.profile_private\|\|!\(p\.photos&&p\.photos\.length\)\)/);
  assert.match(search, /!b\.profile_private&&online\(b\)/);
  assert.match(search, /!a\.profile_private&&online\(a\)/);
});
