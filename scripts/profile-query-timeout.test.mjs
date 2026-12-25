import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync('app-core.js', 'utf8');
const start = source.indexOf(' async function retryProfileQuery(makeQuery,timeoutMs){');
const end = source.indexOf('\n // Read the member\'s own location once', start);
assert.ok(start >= 0 && end > start, 'profile query retry helper must exist');
const helper = source.slice(start, end).trim();
const makeRetry = (withAbortController = true) => vm.runInNewContext(
  '(' + helper + ')',
  {
    Promise,
    Error,
    AbortController: withAbortController ? AbortController : undefined,
    window: { setTimeout, clearTimeout }
  }
);

test('profile reads settle after a hard timeout even when the Supabase request never resolves', async () => {
  const retry = makeRetry();
  const signals = [];
  const started = Date.now();
  const result = await retry(() => ({
    abortSignal(signal) { signals.push(signal); return this; },
    then() { return new Promise(() => {}); }
  }), 15);
  assert.ok(Date.now() - started < 1000, 'two timed-out attempts must not leave discovery pending');
  assert.ok(result.error);
  assert.match(result.error.message, /interrompue|impossible/i);
  assert.equal(signals.length, 2);
  assert.ok(signals.every(signal => signal.aborted), 'each timed-out request must be aborted');
});

test('profile reads still work when AbortController is unavailable', async () => {
  const retry = makeRetry(false);
  const result = await retry(() => Promise.resolve({ data: [{ id: 'member-1' }], error: null }), 100);
  assert.deepEqual(JSON.parse(JSON.stringify(result.data)), [{ id: 'member-1' }]);
  assert.equal(result.error, null);
});

test('a timed-out query is retried once and eventually returns a recoverable error', async () => {
  const retry = makeRetry(false);
  let attempts = 0;
  const result = await retry(() => {
    attempts++;
    return { then() { return new Promise(() => {}); } };
  }, 10);
  assert.equal(attempts, 2);
  assert.ok(result.error);
});

test('the direct self-profile result is reconciled after the discovery request can settle first', () => {
  const direct = source.indexOf('if(directMine)mine=directMine;');
  const reconcile = source.indexOf('var ownProfileIndex=profs.findIndex', direct);
  const avatarSetup = source.indexOf("if(mine&&mine.avatar&&(mine.avatar.type==='pro-vector'", direct);
  assert.ok(direct >= 0 && reconcile > direct && avatarSetup > reconcile,
    'the direct profile must be inserted or refreshed in the discovery list before later rendering');
  assert.match(source.slice(reconcile, avatarSetup), /if\(ownProfileIndex>=0\)profs\[ownProfileIndex\]=mine;else profs\.unshift\(mine\)/);
});
