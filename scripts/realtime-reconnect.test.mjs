import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const app = fs.readFileSync('app-core.js', 'utf8');

test('message realtime channels recover after a closed or timed-out subscription', () => {
  assert.match(app, /function scheduleMessageChannelReconnect\(\)/);
  assert.match(app, /Math\.min\(30000,1000\*Math\.pow\(2,Math\.min\(msgReconnectAttempt,5\)\)\)/);
  assert.match(app, /status==='CHANNEL_ERROR'\|\|status==='TIMED_OUT'\|\|status==='CLOSED'[\s\S]*?scheduleMessageChannelReconnect\(\)/);
});

test('realtime recovery ignores stale channel callbacks and resets backoff on success', () => {
  assert.match(app, /if\(msgChannel!==channel\)return/);
  assert.match(app, /msgRealtimeReady=true;msgReconnectAttempt=0/);
  assert.match(app, /if\(msgReconnectTimer\)\{clearTimeout\(msgReconnectTimer\);msgReconnectTimer=null\}/);
});

test('network return and foreground resume recreate an unavailable message channel', () => {
  assert.match(app, /window\.addEventListener\('online',function\(\)\{malResumeSession\(\)\}/);
  assert.match(app, /document\.addEventListener\('visibilitychange',function\(\)\{if\(document\.hidden\)[\s\S]*?else\{malResumeSession\(\)\}/);
  assert.match(app, /subOn=false;msgRealtimeReady=false;[\s\S]*?restartPresence\(\);sub\(\);startBackgroundTaskTimers\(\)/);
  assert.match(app, /if\(tab==='chat'&&open\)\{await loadChat\(\);if\(revision!==malAuthRevision\|\|!me\|\|me\.id!==next\.id\)return\}/);
});

test('chat, polling and match requests have bounded waits so stale network calls cannot lock the UI', () => {
  assert.match(app, /function malChatRequest\(query,timeoutMs\)[\s\S]*?query\.abortSignal\(controller\.signal\)[\s\S]*?controller\.abort\(\)[\s\S]*?Promise\.race\(/);
  assert.match(app, /var r=await malChatRequest\(query,12000\)/);
  assert.match(app, /blockedTask=malChatRequest\(sb\.rpc\('is_blocked_with',[\s\S]*?8000\)/);
  assert.match(app, /var c=await malChatRequest\(sb\.from\('messages'\)[\s\S]*?12000\)/);
  assert.match(app, /messageTask=malChatRequest\(query,12000\)/);
  assert.match(app, /if\(tab!=='chat'\)\{/);
  assert.match(app, /if\(tab==='chat'&&open&&!document\.hidden\)loadChat\(\)/);
  assert.match(app, /if\(tab==='chat'&&!document\.hidden\)loadChat\(\)/);
  assert.ok(app.includes("var results=await Promise.all(ids.map(function(id){return malChatRequest(sb.rpc('est_match',{p_autre:id}),8000)}));"));
  assert.match(app, /var result=await malChatRequest\(sb\.from\('messages'\)\.insert\(safePayload\)[\s\S]*?15000\)/);
});

test('member presence channels recover after closure and ignore stale callbacks', () => {
  assert.match(app, /function schedulePresenceReconnect\(\)/);
  assert.match(app, /Math\.min\(30000,1000\*Math\.pow\(2,Math\.min\(presenceReconnectAttempt,5\)\)\)/);
  assert.match(app, /if\(presenceChannel!==channel\)return/);
  assert.match(app, /status==='CHANNEL_ERROR'\|\|status==='TIMED_OUT'\|\|status==='CLOSED'[\s\S]*?schedulePresenceReconnect\(\)/);
  assert.match(app, /function restartPresence\(\)/);
});

test('presence recovery runs after connectivity returns and foreground resume', () => {
  assert.match(app, /restartPresence\(\);sub\(\);startBackgroundTaskTimers\(\)/);
  assert.match(app, /presenceReconnectAttempt=0/);
  assert.match(app, /function stopPresence\(\)[\s\S]*?clearTimeout\(presenceReconnectTimer\)/);
});

test('typing indicators recover after channel errors with bounded retries', () => {
  assert.match(app, /function scheduleTypingReconnect\(id\)/);
  assert.match(app, /Math\.min\(30000,1000\*Math\.pow\(2,Math\.min\(typingReconnectAttempt,5\)\)\)/);
  assert.match(app, /status==='CHANNEL_ERROR'\|\|status==='TIMED_OUT'\|\|status==='CLOSED'[\s\S]*?scheduleTypingReconnect\(id\)/);
  assert.match(app, /if\(typingChannel!==channel\)return/);
});

test('typing reconnect stops when the conversation closes and resumes on foreground or network return', () => {
  assert.match(app, /function closeTypingChannel\(\)[\s\S]*?clearTimeout\(typingReconnectTimer\)/);
  assert.match(app, /if\(tab==='chat'&&open\)startTypingChannel\(open\)/);
});
