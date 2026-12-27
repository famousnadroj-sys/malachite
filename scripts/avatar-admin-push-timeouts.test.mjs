import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const avatar = readFileSync('malachite-avatar-ui.js', 'utf8');
const premium = readFileSync('malachite-premium-profiles.js', 'utf8');
const adminPush = readFileSync('admin-push.js', 'utf8');

test('3D avatar uploads and temporary-file cleanup have bounded waits', () => {
  assert.match(avatar, /malRequestResult\(sb\.storage\.from\('profile-photos'\)\.upload\(path,blob/);
  assert.match(avatar, /20000,'Envoi de l’avatar 3D'/);
  assert.match(avatar, /20000,'Envoi de l’avatar en attente'/);
  assert.match(avatar, /malRequestResult\(sb\.storage\.from\('profile-photos'\)\.remove/);
  assert.doesNotMatch(avatar, /await sb\.storage\.from\('profile-photos'\)\.(?:upload|remove)/);
});

test('payment receipt upload, submission and cleanup are bounded and session-scoped', () => {
  assert.match(avatar, /20000,'Envoi du justificatif privé'/);
  assert.match(avatar, /12000,'Enregistrement de la demande de paiement'/);
  assert.match(avatar, /var userId=me&&me\.id/);
  assert.match(avatar, /malRequestResult\(sb\.storage\.from\('payment-receipts'\)\.remove/);
  assert.doesNotMatch(avatar, /await sb\.storage\.from\('payment-receipts'\)\.(?:upload|remove)/);
  assert.doesNotMatch(avatar, /await sb\.from\('paiements'\)\.insert/);
});

test('premium profile refresh has a bounded network read', () => {
  assert.match(premium, /malRequestResult\(sb\.from\('profiles'\)\.select\('id,username,prenom,age/);
  assert.match(premium, /4000,'Lecture du profil'/);
  assert.match(premium, /4000,'Nouvelle tentative de lecture du profil'/);
  assert.match(premium, /malProfileReadShouldRetry\(fresh\.error\)/);
  assert.doesNotMatch(premium, /await sb\.from\('profiles'\)\.select\('id,username,prenom,age/);
});

test('admin and call push setup, functions and device cleanup have bounded waits', () => {
  assert.match(adminPush, /function malPushBoundedRequest\(request,timeoutMs,label\)/);
  assert.match(adminPush, /malPushBoundedRequest\(navigator\.serviceWorker\.register/);
  assert.match(adminPush, /malPushBoundedRequest\(navigator\.serviceWorker\.ready/);
  assert.match(adminPush, /malPushBoundedRequest\(registration\.pushManager\.getSubscription/);
  assert.match(adminPush, /malPushBoundedRequest\(registration\.pushManager\.subscribe/);
  assert.match(adminPush, /malPushBoundedRequest\(window\.sb\.functions\.invoke\("malachite-admin-push"/);
  assert.match(adminPush, /malPushBoundedRequest\(window\.sb\.functions\.invoke\("malachite-call-push"/);
  assert.match(adminPush, /malPushBoundedRequest\(subscription\.unsubscribe\(\)/);
});

test('push timeout rejects stalled work and aborts when the operation supports AbortSignal', async () => {
  const start = adminPush.indexOf('function malPushBoundedRequest(');
  const end = adminPush.indexOf('\nfunction b64ToBytes', start);
  assert.ok(start >= 0 && end > start);
  const sandbox = { AbortController, Promise, setTimeout, clearTimeout };
  runInNewContext(adminPush.slice(start, end) + '\nthis.runBounded = malPushBoundedRequest;', sandbox);
  let aborted = false;
  const stalled = {
    abortSignal(signal) {
      signal.addEventListener('abort', () => { aborted = true; });
      return new Promise(() => {});
    }
  };
  await assert.rejects(sandbox.runBounded(stalled, 5, 'Test push'), /Test push a expiré/);
  assert.equal(aborted, true);
});

test('admin push activation loads the VAPID key from the authenticated project and rotates mismatched subscriptions', () => {
  assert.doesNotMatch(adminPush, /MAL_VAPID_PUBLIC_KEY/);
  assert.match(adminPush, /action:"public-key"/);
  assert.match(adminPush, /sameVapidKey\(subscription\.options\.applicationServerKey,publicKeyBytes\)/);
  assert.match(adminPush, /subscription\.unsubscribe\(\)/);
  assert.match(adminPush, /applicationServerKey:publicKeyBytes/);
});

test('admin call push activation also loads the project-scoped key and rotates mismatched subscriptions', () => {
  assert.match(adminPush, /action:"public-key"/);
  assert.match(adminPush, /malachite-call-push.*action:"public-key"/);
  assert.match(adminPush, /sameVapidKey\(subscription\.options\.applicationServerKey,publicKeyBytes\)/);
  assert.doesNotMatch(adminPush, /MAL_VAPID_PUBLIC_KEY/);
});
