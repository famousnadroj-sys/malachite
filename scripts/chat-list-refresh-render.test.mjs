import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync('app-core.js', 'utf8');
const start = source.indexOf('async function loadChat(){');
const end = source.indexOf('\nasync function insertChatMessage', start);
assert.ok(start >= 0 && end > start, 'loadChat must exist');
const loadChat = source.slice(start, end);

test('chat list loading state is rendered immediately on entry', () => {
  assert.match(loadChat, /if\(!current\)\{chatListGeneration\+\+;chatListCursorId='';chatListHasMore=false;chatListLoadMoreBusy=false;chatListLoadMoreError=false;chatListLoading=true;chatListLoadError=false;if\(tab==='chat'\)draw\(true\);\}/);
});

test('chat list is redrawn after every successful refresh, even when its data is unchanged', () => {
  assert.match(loadChat, /chatListLoading=false;chatListLoadError=false;[\s\S]*?if\(sig!==lastSig\)lastSig=sig;\s*draw\(true\);/);
  assert.doesNotMatch(loadChat, /if\(sig!==lastSig\)\{lastSig=sig;draw\(true\)\}/);
});

test('failed chat-list refreshes clear loading and render a retry state', () => {
  assert.match(loadChat, /chatListLoading=false;chatListLoadError=true;draw\(true\)/);
});


test('conversation list keeps the newest message per participant in descending message order', async () => {
  const rows = [
    { id: 100, de: 'self', a: 'alice', texte: 'Alice récent', created_at: '2026-12-18T09:00:00Z' },
    { id: 99, de: 'bob', a: 'self', texte: 'Bob récent', created_at: '2026-12-18T08:59:00Z' },
    { id: 98, de: 'self', a: 'bob', texte: 'Bob ancien', created_at: '2026-12-18T08:58:00Z' },
    { id: 97, de: 'carol', a: 'self', texte: 'Carol récent', created_at: '2026-12-18T08:57:00Z' },
    { id: 96, de: 'self', a: 'alice', texte: 'Alice ancien', created_at: '2026-12-18T08:56:00Z' }
  ];
  const query = {};
  for (const method of ['select', 'or', 'order', 'limit']) query[method] = () => query;
  const hydrated = [];
  let draws = 0;
  const context = {
    me: { id: 'self' }, tab: 'chat', open: null,
    chatLoadBusyKeys: {}, chatLoadQueuedKeys: {},
    chatListGeneration: 0, chatListCursorId: '', chatListHasMore: false,
    chatListLoadMoreBusy: false, chatListLoadMoreError: false,
    chatListLoading: false, chatListLoadError: false,
    chatCursorFor: null, chatCursorId: 0, chatBeforeId: 0,
    chatHasOlder: false, chatInitialLoading: false,
    malNavigationGeneration: 4, convs: [], lastSig: '',
    sb: { from: () => query },
    malChatRequest: async () => ({ data: rows, error: null }),
    malMergeInboxMessages: () => {}, updNav: () => {},
    malHydrateChatProfiles: (ids, uid, generation, navGeneration) => hydrated.push({ ids, uid, generation, navGeneration }),
    draw: () => { draws++; },
    console: { warn() {} },
    Date, Promise, Object, Array, JSON, String
  };
  const start = source.indexOf('async function loadChat(){');
  const end = source.indexOf('\nasync function malHydrateChatProfiles', start);
  assert.ok(start >= 0 && end > start, 'loadChat must exist');
  vm.runInNewContext(source.slice(start, end), context);
  await context.loadChat();
  assert.equal(JSON.stringify(context.convs.map(row => [row.o, row.t])), JSON.stringify([
    ['alice', 'Alice récent'],
    ['bob', 'Bob récent'],
    ['carol', 'Carol récent']
  ]));
  assert.equal(context.chatListCursorId, '96');
  assert.equal(context.chatListHasMore, false);
  assert.equal(JSON.stringify(hydrated[0].ids), JSON.stringify(['alice', 'bob', 'carol']));
  assert.equal(hydrated[0].uid, 'self');
  assert.ok(draws >= 2, 'loading and successful data states must both render');
});
