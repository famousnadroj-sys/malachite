import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const source = readFileSync('app-core.js', 'utf8');
function deferred() {
  let resolve;
  const promise = new Promise((r) => { resolve = r; });
  return { promise, resolve };
}
function queryBuilder() {
  const q = {};
  for (const method of ['select', 'or', 'gt', 'order', 'limit', 'in']) q[method] = () => q;
  return q;
}
function extract(startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker, start);
  assert.ok(start >= 0 && end > start, startMarker + ' must exist');
  return source.slice(start, end);
}

test('message background poll discards results when the authenticated account changes mid-request', async () => {
  const pending = deferred();
  const events = [];
  const context = {
    me: { id: 'account-a' }, document: { hidden: false }, pollBusy: false,
    tab: 'home', allMsgs: [{ id: 7 }], lastMsgId: 7, pollInit: true,
    rdvPolledAt: Date.now(), open: null, convs: [], profs: [], presenceReady: true,
    sb: { from: () => queryBuilder() },
    malChatRequest: () => pending.promise,
    loadRdv: async () => null,
    rdvEvents: () => events.push('rdv'),
    updNav: () => events.push('nav'),
    $: () => null,
    console: { warn() {} },
    Date, Promise, Object, Array, Set
  };
  vm.runInNewContext(extract('async function poll(){', 'var matchPollBusy='), context);
  const running = context.poll();
  await Promise.resolve();
  context.me = { id: 'account-b' };
  pending.resolve({ data: [{ id: 99, de: 'account-a', a: 'other' }], error: null });
  await running;
  assert.deepEqual(context.allMsgs.map((m) => m.id), [7], 'old-account messages must not enter the new account state');
  assert.deepEqual(events, [], 'old-account polling must not update the new account UI');
  assert.equal(context.pollBusy, false, 'the polling lock must always be released');
});

test('Match background poll discards results after an account switch and state reset', async () => {
  const pending = deferred();
  const notices = [];
  const context = {
    me: { id: 'account-a' }, document: { hidden: false }, matchPollBusy: false,
    ans: { 'liked-profile': true }, matchPollCursor: 0, matchPollKnown: {},
    mset: null,
    malChatRequest: () => pending.promise,
    notify: (...args) => notices.push(args),
    prof: () => ({ prenom: 'Ancien compte' }),
    console: { warn() {} },
    Date, Promise, Object, Array
  };
  vm.runInNewContext(extract('var matchPollBusy=false', 'function ago('), context);
  const running = context.matchPoll();
  await Promise.resolve();
  context.me = { id: 'account-b' };
  context.resetMatchPollState();
  pending.resolve({ data: true, error: null });
  await running;
  assert.equal(context.mset, null, 'old-account Match results must not repopulate reset state');
  assert.deepEqual(Object.keys(context.matchPollKnown), [], 'old-account Match baselines must not cross sessions');
  assert.deepEqual(notices, [], 'an old-account result must not trigger a Match notification');
  assert.equal(context.matchPollBusy, false, 'the Match polling lock must always be released');
});
