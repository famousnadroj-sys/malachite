import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('calls.js', 'utf8');
const expiryMigration = readFileSync('supabase/migrations/20261227200000_call_session_expiry_server_authoritative.sql', 'utf8');

test('push subscription registration is bound to the initiating account', () => {
  assert.match(source, /async function saveCallPushSubscription\(subscription,expectedUid\)/);
  assert.match(source, /if\(!uid\|\|!me\|\|me\.id!==uid\|\|!subscription\)/);
  assert.match(source, /var saved=await malCallBoundedRequest\(sb\.functions\.invoke\('malachite-call-push'/);
  assert.match(source, /if\(!me\|\|me\.id!==uid\)throw new Error\('Session modifiée pendant l’enregistrement/);
});

test('push subscription sync checks account identity after browser awaits', () => {
  const start = source.indexOf('async function syncCallPushSubscription(){');
  const end = source.indexOf('window.malEnableCallNotifications=', start);
  assert.ok(start >= 0 && end > start);
  const block = source.slice(start, end);
  assert.match(block, /var uid=me&&me\.id/);
  assert.match(block, /await malCallBoundedRequest\(navigator\.serviceWorker\.ready,10000,'Service Worker des notifications d’appel'\);if\(!me\|\|me\.id!==uid\)return false/);
  assert.match(block, /await malCallBoundedRequest\(reg\.pushManager\.getSubscription\(\),8000,'Lecture de la souscription push'\);if\(!me\|\|me\.id!==uid\)return false/);
  assert.match(block, /saveCallPushSubscription\(sub,uid\)/);
});

test('manual push activation revalidates the session after every permission and service-worker wait', () => {
  const start = source.indexOf('window.malEnableCallNotifications=async function(){');
  const end = source.indexOf('function startInbox(){', start);
  assert.ok(start >= 0 && end > start);
  const block = source.slice(start, end);
  assert.match(block, /var uid=me&&me\.id/);
  assert.ok((block.match(/!me\|\|me\.id!==uid/g) || []).length >= 4);
  assert.match(block, /saveCallPushSubscription\(sub,uid\)/);
});

test('changing account closes the old incoming-call overlay and ringtone', () => {
  const start = source.indexOf('function stopCallInbox(){');
  const end = source.indexOf('function vapidKeyBytes', start);
  assert.ok(start >= 0 && end > start);
  const block = source.slice(start, end);
  assert.match(block, /var hadIncoming=!!incoming/);
  assert.match(block, /if\(hadIncoming\)\{stopRingtone\(\);closeUI\(\)\}/);
  assert.match(block, /incoming=null/);
});

test('call history errors from an old account cannot overwrite the new account view', () => {
  assert.match(source, /catch\(e\)\{if\(!me\|\|me\.id!==uid\)return;console\.warn\('Historique des appels Malachite'/);
  assert.match(source, /async function callCenterGet\(id,expectedUid\)\{var uid=expectedUid\|\|me&&me\.id/);
  assert.match(source, /if\(!me\|\|me\.id!==uid\)throw new Error\('La session a changé/);
});

test('active calls are torn down when authentication changes to another account', () => {
  assert.match(source, /if\(callState&&\(!next\|\|\(callState\.caller_id!==next\.id&&callState\.callee_id!==next\.id\)\)\)finishCall\(false\)/);
});

test('call-center actions capture and revalidate the initiating account', () => {
  assert.match(source, /window\.malCallCenterAnswer=async function\(id\)\{var uid=me&&me\.id/);
  assert.match(source, /window\.malCallCenterReject=async function\(id\)\{var uid=me&&me\.id/);
  assert.match(source, /window\.malCallCenterResume=async function\(id\)\{\n  var uid=me&&me\.id/);
  assert.match(source, /window\.malCallCenterEnd=async function\(id\)\{\n  var uid=me&&me\.id/);
  assert.match(source, /callCenterGet\(id,uid\)/);
});

test('outgoing call entitlement and session creation remain bound to the initiating account', () => {
  assert.match(source, /async function hasPass\(expectedUid\)/);
  assert.match(source, /async function startCall\(mode\)\{\n  var uid=me&&me\.id/);
  assert.match(source, /var entitled=await hasPass\(uid\);if\(!me\|\|me\.id!==uid\)return/);
  assert.match(source, /await subscribeReady\(ch\);if\(!me\|\|me\.id!==uid\)/);
  assert.match(source, /await malCallBoundedRequest\(sb\.rpc\('start_call_session'[\s\S]*?if\(!me\|\|me\.id!==uid\)/);
});

test('accepting or rejecting an incoming call cannot update the next account UI', () => {
  assert.match(source, /async function acceptIncoming\(\)\{var uid=me&&me\.id,row=incoming/);
  assert.match(source, /async function rejectIncoming\(\)\{var uid=me&&me\.id,row=incoming/);
  assert.match(source, /await malCallBoundedRequest\(sb\.rpc\('update_my_call_session_status',\{p_id:row\.id,p_status:'accepted'\}\),12000,'Acceptation de l’appel'\);if\(!me\|\|me\.id!==uid\)return;var accepted=Array\.isArray\(r\.data\)/);
  assert.match(source, /await malCallBoundedRequest\(sb\.rpc\('update_my_call_session_status',\{p_id:row\.id,p_status:'rejected'\}\),10000,'Refus de l’appel'\);if\(!me\|\|me\.id!==uid\)return;if\(result\.error\)/);
});

test('service-worker call actions cannot dismiss or display another account incoming-call UI', () => {
  assert.match(source, /var id=data\.call_session_id,uid=me&&me\.id/);
  assert.match(source, /if\(!me\|\|me\.id!==uid\)return;\n     if\(result\.error\)/);
  assert.match(source, /eq\('callee_id',uid\)[\s\S]*?if\(me&&me\.id===uid&&!result\.error/);
});

test('call teardown retries stop immediately when the authenticated account changes', () => {
  assert.match(source, /function finishCall\(updateServer\)\{\n  var s=callState,finishUid=me&&me\.id/);
  assert.match(source, /s\.caller_id===finishUid\|\|s\.callee_id===finishUid/);
  assert.match(source, /endAttempt<3&&!endConfirmed&&me&&me\.id===finishUid/);
  assert.match(source, /callState\.caller_id!==uid&&callState\.callee_id!==uid/);
});

test('incoming call controls verify that the active account is the callee', () => {
  assert.match(source, /async function acceptIncoming\(\)\{var uid=me&&me\.id,row=incoming;if\(!uid\|\|!row\|\|row\.callee_id!==uid\|\|callBusy\)return/);
  assert.match(source, /async function rejectIncoming\(\)\{var uid=me&&me\.id,row=incoming;if\(!uid\|\|!row\|\|row\.callee_id!==uid\|\|callBusy\)return/);
});

test('outgoing call realtime and expiry callbacks stop after an account switch', () => {
  assert.match(source, /if\(!me\|\|me\.id!==uid\|\|!row\|\|!callState\|\|callState\.id!==id\)return/);
  assert.match(source, /if\(!me\|\|me\.id!==uid\|\|!callState\|\|callState\.id!==id\|\|callState\.finishing/);
  assert.match(source, /if\(!me\|\|me\.id!==uid\)return;\n     console\.warn\('Expiration de l’appel non confirmée/);
});

test('accepted-call realtime listeners capture and verify their session identity', () => {
  assert.match(source, /async function watchAcceptedCall\(state\)\{var uid=me&&me\.id/);
  assert.match(source, /state\.caller_id!==uid&&state\.callee_id!==uid/);
  assert.match(source, /await subscribeReady\(ch\);if\(!me\|\|me\.id!==uid\|\|!callState\|\|callState\.id!==id\)return/);
  assert.match(source, /if\(!me\|\|me\.id!==uid\|\|!row\|\|!callState\|\|callState\.id!==id\)return/);
});

test('call-center refreshes queued during an old account request are retried for the active account', () => {
  assert.match(source, /var callCenterBusy=false,callCenterQueued=false/);
  assert.match(source, /if\(callCenterBusy\)\{callCenterQueued=true;return\}/);
  assert.match(source, /finally\{callCenterBusy=false;if\(callCenterQueued&&me&&tab==='calls'\)\{callCenterQueued=false;window\.setTimeout\(loadCallCenter,0\)\}\}/);
});

test('outgoing call expiry is assigned by the database and the caller timer follows the returned timestamp', () => {
  assert.match(source, /p_expires_at:null/);
  assert.match(source, /if\(!created\|\|!created\.id\|\|!created\.expires_at\)/);
  assert.match(source, /var pendingExpiryAt=Date\.parse\(created\.expires_at\)/);
  assert.match(source, /expires_at:created\.expires_at/);
  assert.match(source, /Math\.max\(1000,pendingExpiryAt-Date\.now\(\)\+500\)/);
});

test('database assigns a server-clock 90-second expiry when the caller sends null', () => {
  assert.match(expiryMigration, /v_expires_at := coalesce\(p_expires_at, pg_catalog\.clock_timestamp\(\) \+ interval '90 seconds'\)/);
  assert.match(expiryMigration, /values\\s*\\(p_id, v_uid, p_callee_id, p_room, p_mode, 'pending', v_expires_at\\)/);
  assert.match(expiryMigration, /v_expires_at > pg_catalog\.clock_timestamp\(\) \+ interval '90 seconds'/);
});
