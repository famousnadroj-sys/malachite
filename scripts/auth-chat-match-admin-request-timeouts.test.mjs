import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('app-core.js', 'utf8');

function block(startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker, start);
  assert.ok(start >= 0 && end > start, 'Missing source block: ' + startMarker);
  return source.slice(start, end);
}

test('signup and login checks, account creation and session changes have bounded waits', () => {
  const signupNext = block('async function signupNext()', '\nfunction signupBack');
  const auth = block('async function auth()', '\nfunction mascotHint');
  assert.match(signupNext, /malRequestResult\(sb\.functions\.invoke\('username-login'/);
  assert.match(signupNext, /10000,'Vérification du nom d’utilisateur'/);
  assert.match(auth, /malBoundedRequest\(sb\.auth\.signUp/);
  assert.match(auth, /15000,'Création du compte'/);
  assert.match(auth, /malBoundedRequest\(sb\.auth\.signInWithPassword/);
  assert.match(auth, /12000,'Connexion au compte'/);
  assert.match(auth, /malBoundedRequest\(sb\.functions\.invoke\('username-login'/);
  assert.match(auth, /malBoundedRequest\(sb\.auth\.setSession/);
  assert.match(source, /async function out\(\)\{try\{var result=await malBoundedRequest\(sb\.auth\.signOut\(\),8000,'Déconnexion'/);
});

test('small chat uploads and large resumable transfers always terminate', () => {
  const upload = block('async function uploadChatAsset', '\nfunction setChatUploadStatus');
  assert.match(upload, /malRequestResult\(sb\.storage\.from\('chat-media'\)\.upload/);
  assert.match(upload, /20000,'Envoi du média'/);
  assert.match(upload, /uploadTimer=setTimeout/);
  assert.match(upload, /},180000\)/);
  assert.match(upload, /upload\.abort\(true\)/);
  assert.match(upload, /malRequestResult\(sb\.storage\.from\('chat-media'\)\.remove/);
});

test('admin access, payment moderation, reports, suspensions and blocks are bounded', () => {
  const access = block('async function malCheckAdminAccess()', '\nasync function loadAdm');
  const admin = block('async function trt(id,ok)', '\nvar payOpen=');
  assert.match(access, /malRequestResult\(sb\.rpc\('malachite_ai_manager_is_admin'\),10000/);
  assert.match(admin, /malBoundedRequest\(sb\.rpc\('traiter_paiement',args\),12000/);
  assert.match(admin, /malRequestResult\(sb\.from\('signalements'\)\.update/);
  assert.match(admin, /malRequestResult\(sb\.functions\.invoke\('admin-user-moderation'/);
  assert.match(admin, /malRequestResult\(isBlocked\?sb\.from\('blocages'\)/);
  const unsuspend = block('async function unsuspendMember(id)', '\nfunction suspensionsAdmin');
  assert.match(unsuspend, /malRequestResult\(sb\.functions\.invoke\('admin-user-moderation'/);
});

test('Match choices, received likes and linked-message reads are bounded', () => {
  const swipe = block('async function swipe(d)', '\nfunction bindDrag');
  const received = block('async function openReceivedLikes()', '\nfunction fit');
  const linked = block('async function openLinkedMessage(userId,messageId)', '\nfunction closeConv');
  assert.match(swipe, /malBoundedRequest\(sb\.from\('avis_match'\)\.upsert/);
  assert.match(swipe, /malRequestResult\(sb\.rpc\('est_match'/);
  assert.match(swipe, /var id=el\.dataset\.id,uid=me&&me\.id;if\(!uid\)return/);
  assert.match(swipe, /if\(!me\|\|me\.id!==uid\)return;[\s\S]{0,100}if\(saved\.error\)/);
  assert.match(swipe, /await loadMatchData\(\);[\s\S]{0,100}if\(!me\|\|me\.id!==uid\|\|tab!=='match'\)return/);
  assert.match(swipe, /setTimeout\(function\(\)\{if\(me&&me\.id===uid&&tab==='match'\)draw\(true\)\},250\)/);
  assert.match(received, /malBoundedRequest\(sb\.rpc\('match_received_likes'/);
  assert.match(linked, /malBoundedRequest\(sb\.from\('messages'\)\.select/);
  assert.match(linked, /8000,'Vérification du message ciblé'/);
});


test('Match member-scoped data is cleared on account changes', () => {
  const reset = block('function malResetMatchViewState()', '\nasync function loadMatchData');
  for (const field of ['ans={}', 'cel={}', 'matchQuota=null', 'receivedLikesData=null', 'matchCompatibleIds=null', 'matchCompatibilityReady=false', 'matchQuotaError=false', 'matchReceivedLikesError=false', 'matchLikesGeneration++']) {
    assert.ok(reset.includes(field), 'Match reset must clear ' + field);
  }
  assert.match(source, /resetMatchPollState\(\);malResetMatchViewState\(\);malResetSearchState\(\);malResetChatListState\(\);malAdminAuthorized=false/);
  assert.ok(source.includes('if(previousId!==(next&&next.id)){malResetMatchViewState();malResetSearchState();malResetChatListState();malCloseReceivedLikesModal()}'));
});

test('Match quota, received likes and compatibility requests settle independently', () => {
  const loader = block('async function loadMatchData()', '\nfunction matchQuotaMarkup');
  assert.equal((loader.match(/malRequestResult\(sb\.rpc\(/g) || []).length, 3);
  assert.doesNotMatch(loader, /Promise\.all\(\[\s*malBoundedRequest/);
  assert.match(loader, /matchCompatibilityReady=!!\(results\[2\]&&!results\[2\]\.error&&Array\.isArray\(results\[2\]\.data\)\)/);
  assert.match(loader, /matchQuotaError=!!\(results\[0\]&&results\[0\]\.error\);matchReceivedLikesError=!!\(results\[1\]&&results\[1\]\.error\)/);
});

test('Match dashboard distinguishes failed received-like and quota requests from empty results', () => {
  const quota = block('function matchQuotaMarkup()', '\nfunction matchExperience');
  const experience = block('function matchExperience()', '\nasync function openReceivedLikes');
  assert.match(quota, /if\(matchQuotaError\)/);
  assert.match(experience, /matchReceivedLikesError\?'Actualiser':total/);
  assert.match(source, /matchQuotaError=!!\(results\[0\]&&results\[0\]\.error\);matchReceivedLikesError=!!\(results\[1\]&&results\[1\]\.error\)/);
});

test('received likes fetch profiles missing from the current discovery cache in bounded batches', () => {
  const received = block('async function openReceivedLikes()', '\nfunction ice');
  assert.match(received, /var ids=Array\.isArray\(receivedLikesData\.ids\)\?receivedLikesData\.ids\.filter\(Boolean\):\[\]/);
  assert.match(received, /ids\.slice\(nextIndex,nextIndex\+40\)/);
  assert.match(received, /\.in\('id',batch\)/);
  assert.match(received, /if\(Array\.isArray\(profs\)\)[\s\S]{0,250}profs\.push\(p\)/);
  assert.match(received, /if\(!me\|\|me\.id!==uid\|\|tab!=='match'\)\{if\(malReceivedLikesModal===d\)malCloseReceivedLikesModal\(\);else if\(document\.body\.contains\(d\)\)d\.remove\(\);return\}/);
  assert.match(source, /if\(previousId!==\(nextUser&&nextUser\.id\)\)\{resetMatchPollState\(\);malResetMatchViewState\(\);malResetSearchState\(\);malResetChatListState\(\);malAdminAuthorized=false;malAdminCheckedFor=null;malAdminLastConfirmedFor=null;malCloseReceivedLikesModal\(\)\}me=nextUser/);
  assert.match(received, /var requestGeneration=\+\+matchLikesGeneration,navigationGeneration=malNavigationGeneration/);
  assert.match(received, /navigationGeneration!==malNavigationGeneration/);
  assert.match(received, /data-received-like-more/);
});
