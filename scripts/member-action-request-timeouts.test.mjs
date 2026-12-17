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

test('appointment creation and responses use bounded requests and report failures', () => {
  const create = block('async function mkRdv()', '\nasync function repRdv');
  const respond = block('async function repRdv', '\nvar PRIX=');
  assert.match(create, /malBoundedRequest\(sb\.from\('rendez_vous'\)\.insert/);
  assert.match(create, /12000,'Envoi de l’invitation de rendez-vous'/);
  assert.match(create, /catch\(error\)/);
  assert.match(respond, /malBoundedRequest\(sb\.from\('rendez_vous'\)\.update/);
  assert.match(respond, /12000,'Mise à jour du rendez-vous'/);
  assert.match(respond, /if\(r\.error\)throw r\.error/);
});

test('match actions, preference saves and feedback cannot hang indefinitely', () => {
  const matchResponse = block('async function avis(ok)', '\nasync function compressChatImage');
  const preferences = block('async function savePrefs()', '\nfunction radar()');
  const feedback = block('async function sendAvis()', '\nvar IC=');
  assert.match(matchResponse, /malBoundedRequest\(sb\.from\('avis_match'\)\.upsert/);
  assert.match(matchResponse, /catch\(error\)/);
  assert.match(preferences, /malBoundedRequest\(sb\.rpc\('update_my_preferences'/);
  assert.match(preferences, /catch\(error\)/);
  assert.match(feedback, /malBoundedRequest\(sb\.from\('avis_site'\)\.insert/);
  assert.match(feedback, /catch\(error\)/);
});

test('message receipt synchronization and referral preview use bounded waits', () => {
  const referral = block('async function malLoadReferralPreview()', '\nvar malDeferredInstallPrompt');
  const receipts = block('async function loadReceiptsForRows(rows)', '\nfunction handleReceiptEvent');
  const sync = block('async function syncIncomingDeliveries()', '\n\nfunction bub');
  assert.match(referral, /malBoundedRequest\(sb\.rpc\('get_malachite_referrer_preview'/);
  assert.match(receipts, /malRequestResult\(sb\.from\('message_receipts'\)\.select/);
  assert.match(receipts, /malRequestResult\(sb\.from\('message_receipts'\)\.upsert/);
  assert.match(receipts, /malRequestResult\(sb\.from\('message_receipts'\)\.update/);
  assert.match(sync, /malRequestResult\(sb\.from\('messages'\)\.select/);
});

test('profile reporting also has a bounded, user-visible failure path', () => {
  const report = block('async function rep(id)', '\nfunction others()');
  assert.match(report, /malBoundedRequest\(sb\.from\('signalements'\)\.insert/);
  assert.match(report, /catch\(error\)/);
});
