import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync('calls.js', 'utf8');

test('call provider, access checks, and call-session mutations have bounded waits', () => {
  assert.match(source, /malCallBoundedRequest\(sb\.functions\.invoke\('malachite-jaas-token'/);
  assert.match(source, /malCallBoundedRequest\(sb\.from\('statuts'\)\.select\('premium_until'\)/);
  assert.match(source, /malCallBoundedRequest\(sb\.from\('paiements'\)\.select\('id,entitlement_expires_at/);
  assert.match(source, /malCallBoundedRequest\(sb\.rpc\('start_call_session'/);
  assert.match(source, /malCallBoundedRequest\(sb\.rpc\('update_my_call_session_status'/);
  assert.match(source, /malCallBoundedRequest\(sb\.functions\.invoke\('malachite-jaas-token',\{body:\{action:'token'/);
});

test('call history and detail requests cannot leave the Calls tab loading forever', () => {
  assert.match(source, /malCallBoundedRequest\(sb\.from\('call_sessions'\)\.select\('id,caller_id,callee_id,mode,status,created_at/);
  assert.match(source, /malCallBoundedRequest\(sb\.from\('call_sessions'\)\.select\('id,caller_id,callee_id,mode,status,room/);
  assert.match(source, /catch\(e\)\{if\(!me\|\|me\.id!==uid\)return;console\.warn\('Historique des appels Malachite'/);
});

test('accepted-call verification and call-center termination also have bounded waits', () => {
  assert.match(source, /var current=await malCallBoundedRequest\(sb\.from\('call_sessions'\)\.select\('status'\)/);
  assert.match(source, /malCallBoundedRequest\(sb\.rpc\('update_my_call_session_status',\{p_id:id,p_status:'ended'\}\),8000,'Fin de la session d’appel'\)/);
});

test('push, payment history and payment moderation use bounded network requests', () => {
  assert.match(source, /malCallBoundedRequest\(sb\.functions\.invoke\('malachite-call-push'/);
  assert.match(source, /malCallBoundedRequest\(navigator\.serviceWorker\.ready,10000,'Service Worker des notifications d’appel'\)/);
  assert.match(source, /malCallRequestResult\(sb\.rpc\('update_my_call_session_status'/);
  assert.match(source, /malCallRequestResult\(sb\.from\('paiements'\)\.select/);
  assert.match(source, /malCallBoundedRequest\(sb\.rpc\('traiter_paiement'/);
  assert.match(source, /malCallRequestResult\(sb\.rpc\('malachite_ai_manager_is_admin'/);
});

test('the shared call timeout rejects stalled requests and aborts when supported', async () => {
  const start = source.indexOf('function malCallBoundedRequest(');
  const end = source.indexOf('\n function malCallRequestResult', start);
  assert.ok(start >= 0 && end > start);
  const sandbox = { AbortController, Promise, setTimeout, clearTimeout };
  runInNewContext(source.slice(start, end) + '\nthis.runBounded = malCallBoundedRequest;', sandbox);
  let aborted = false;
  const stalled = {
    abortSignal(signal) {
      signal.addEventListener('abort', () => { aborted = true; });
      return new Promise(() => {});
    }
  };
  await assert.rejects(sandbox.runBounded(stalled, 5, 'Test appel'), /Test appel a expiré/);
  assert.equal(aborted, true);
});
