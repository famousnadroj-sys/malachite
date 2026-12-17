import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('app-core.js', 'utf8');

test('profile creation checks the originating user after photo upload and profile RPC', () => {
  const start = source.indexOf('async function ensureSignupProfile');
  const end = source.indexOf('var malProfileLoadPromise', start);
  const block = source.slice(start, end);
  assert.match(block, /var md=metadata\|\|user\.user_metadata\|\|\{},age=Number\(md\.age\),uid=user\.id/);
  assert.match(block, /if\(!me\|\|me\.id!==uid\)throw new Error/);
  assert.match(block, /await malBoundedRequest\(sb\.storage\.from\('profile-photos'\)\.upload[\s\S]*?if\(!me\|\|me\.id!==uid\)/);
  assert.match(block, /await malBoundedRequest\(sb\.rpc\('save_my_profile'[\s\S]*?if\(!me\|\|me\.id!==uid\)/);
  assert.match(block, /uploaded&&me&&me\.id===uid/);
});

test('profile photo upload and persistence are bound to the owner account', () => {
  assert.match(source, /async function persistProfilePhotoList\(next,expectedUid\)/);
  assert.match(source, /var uid=expectedUid\|\|me&&me\.id,profile=mine/);
  assert.match(source, /async function up\(el\)\{\n var uid=me&&me\.id,profile=mine/);
  assert.match(source, /await persistProfilePhotoList\(next,uid\)/);
  assert.match(source, /if\(!me\|\|me\.id!==uid\)return;\n if\(upload\.error\)/);
});

test('profile editing rechecks identity after username check, upload and profile save', () => {
  const start = source.indexOf('async function save(){');
  const end = source.indexOf('var MAL_FAST_HOME_VERSION', start);
  const block = source.slice(start, end);
  assert.match(block, /var uid=me&&me\.id/);
  assert.match(block, /await malRequestResult\(sb\.functions\.invoke\('username-login'[\s\S]*?if\(!me\|\|me\.id!==uid\)return/);
  assert.match(block, /await malBoundedRequest\(sb\.storage\.from\('profile-photos'\)\.upload[\s\S]*?if\(!me\|\|me\.id!==uid\)/);
  assert.match(block, /await malBoundedRequest\(sb\.rpc\('save_my_profile'[\s\S]*?if\(!me\|\|me\.id!==uid\)/);
  assert.match(block, /await resolveProfilePhotos\(mine\);if\(!me\|\|me\.id!==uid\)/);
  assert.match(block, /catch\(error\)\{\n  if\(!me\|\|me\.id!==uid\)\{profileSaving=false;return\}/);
});

test('preference writes and review submissions cannot update another account UI', () => {
  assert.match(source, /async function savePrefs\(\)\{var uid=me&&me\.id/);
  assert.match(source, /update_my_preferences'[\s\S]*?if\(!me\|\|me\.id!==uid\)return/);
  assert.match(source, /async function sendAvis\(\)\{var uid=me&&me\.id/);
  assert.match(source, /malBoundedRequest\(sb\.from\('avis_site'\)\.insert\(row\),12000,'Envoi de ton avis'\)/);
  assert.match(source, /if\(!me\|\|me\.id!==uid\)return/);
});

test('profile viewer ignores late profile and photo results from a previous session', () => {
  const start = source.indexOf('window.malOpenProfile=async function');
  const end = source.indexOf('function closeMalProfile', start);
  const block = source.slice(start, end);
  assert.match(block, /var uid=me&&me\.id/);
  assert.match(block, /await profileQuery;\n   if\(!me\|\|me\.id!==uid\)return/);
  assert.match(block, /await Promise\.race\([\s\S]*?if\(!me\|\|me\.id!==uid\)return/);
  assert.match(block, /if\(!me\|\|me\.id!==uid\)return;\n var owner=p\.id===uid/);
});

test('Match decisions and admin moderation remain bound to the initiating account', () => {
  assert.match(source, /async function avis\(ok\)\{var uid=me&&me\.id,target=open/);
  assert.match(source, /malBoundedRequest\(sb\.from\('avis_match'\)\.upsert\(\{autre:target,ok:ok\}\),10000,'Enregistrement du Match'\)/);
  assert.match(source, /if\(!me\|\|me\.id!==uid\|\|open!==target\)return/);
  assert.match(source, /ans\[target\]=ok/);
  assert.match(source, /async function trt\(id,ok\)\{\n var uid=me&&me\.id/);
  assert.match(source, /malBoundedRequest\(sb\.rpc\('traiter_paiement',args\),12000,'Traitement du paiement'\);if\(!me\|\|me\.id!==uid\)return/);
  assert.match(source, /async function moderate\(id,status\)\{var uid=me&&me\.id/);
  assert.match(source, /async function suspendMember\(id\)\{var uid=me&&me\.id/);
  assert.match(source, /admin-user-moderation'[\s\S]*?if\(!me\|\|me\.id!==uid\)return/);
});

test('removing a profile photo uses the original account identity', () => {
  assert.match(source, /async function rm\(i\)\{\n var uid=me&&me\.id,path=ph\[i\]/);
  assert.match(source, /await persistProfilePhotoList\(next,uid\);if\(!me\|\|me\.id!==uid\)return/);
});

test('admin dashboard refreshes queued across an account change are retried for the active admin', () => {
  assert.match(source, /if\(admLoadPromise\)\{admLoadQueued=true;return admLoadPromise\}/);
  assert.match(source, /finally\(function\(\)\{var retryUid=me&&me\.id,retry=!!\(admLoadQueued&&retryUid&&tab==='adm'&&admLoadedFor!==retryUid\)/);
  assert.match(source, /if\(me&&me\.id===retryUid&&tab==='adm'\)loadAdm\(\)/);
});
