import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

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
