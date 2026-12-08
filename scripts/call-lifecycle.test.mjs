import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const calls = readFileSync(new URL('../calls.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

test('calls.js and sw.js are valid scripts', () => {
  assert.doesNotThrow(() => new vm.Script(calls, { filename: 'calls.js' }));
  assert.doesNotThrow(() => new vm.Script(sw, { filename: 'sw.js' }));
});

test('calls start with the microphone open, and the camera open only for video calls', () => {
  assert.ok(!/startWithAudioMuted:true/.test(calls), 'audio must not start muted');
  assert.ok(!/startWithVideoMuted:true/.test(calls), 'video must not be forced muted');
  assert.match(calls, /startWithAudioMuted:false,startWithVideoMuted:state\.mode!=='video'/);
});

test('incoming call screen and ringtone stop when the caller cancels, refuses or the invitation expires', () => {
  assert.match(calls, /function dismissIncoming\(id\)\{/);
  assert.match(calls, /\['ended','rejected','expired'\]\.indexOf\(row\.status\)>=0\)dismissIncoming\(row\.id\)/);
  assert.match(calls, /incomingExpiryTimer=setTimeout\(function\(\)\{dismissIncoming\(row\.id\)\}/);
  // an accepted call must never be dismissed by the remote-state handler
  assert.match(calls, /if\(!incoming\|\|incoming\.id!==id\|\|callBusy\|\|callState\)return false/);
});

test('outgoing calls preflight media, but incoming calls can always be answered without microphone access', () => {
  assert.match(calls, /async function preflightMedia\(mode\)/);
  assert.match(calls, /var media=await preflightMedia\(mode\);/);
  assert.ok(calls.indexOf('var media=await preflightMedia(mode)') < calls.indexOf("sb.rpc('start_call_session'"));
  const acceptStart = calls.indexOf('async function acceptIncoming()');
  const acceptEnd = calls.indexOf('async function rejectIncoming()', acceptStart);
  assert.ok(acceptStart >= 0 && acceptEnd > acceptStart, 'incoming acceptance handler must exist');
  const acceptHandler = calls.slice(acceptStart, acceptEnd);
  assert.doesNotMatch(acceptHandler, /getUserMedia|preflightMedia/);
  assert.ok(acceptHandler.indexOf("sb.rpc('update_my_call_session_status'") < acceptHandler.indexOf('joinJitsi(callState)'), 'acceptance must be recorded before joining JaaS');
});

test('media diagnostics keep working when one Jitsi query fails, and a missing stats API is reported', () => {
  assert.match(calls, /\.map\(function\(query\)\{return Promise\.resolve\(query\)\.catch\(function\(\)\{return undefined\}\)\}\)/);
  assert.match(calls, /media-stats-api-missing/);
  assert.equal((calls.match(/iceState:'unknown',iceState:'unknown'/g) || []).length, 0);
});

test('service worker never reloads a page for incoming-call notifications', () => {
  assert.match(sw, /client\.postMessage\(\{\s*type: "malachite-call-notification-action"/);
  assert.match(calls, /malachite-call-notification-action/);
  assert.match(sw, /incoming_action/);
  assert.equal((sw.match(/silent: false/g) || []).length, 1);
});

test('the fixes keep the earlier PR #224 corrections', () => {
  assert.match(calls, /isMediaStatsFresh\(callMediaStats\.updatedAt,Date\.now\(\),7000\)/);
  assert.match(calls, /incoming-call-rejected-from-notification/);
  assert.match(calls, /callMediaStats\.updatedAt=0;callMediaStats\.iceState='unknown'/);
  assert.match(sw, /destinationUrl\.searchParams\.set\("incoming_action", "reject"\)/);
});

test('tapping "Répondre" with no Malachite page open opens the app on the pending call', () => {
  // service worker: no window client -> openWindow on the push payload url (./?incoming_call=<id>)
  assert.match(sw, /return self\.clients\.openWindow\(destination\)/);
  assert.match(sw, /new URL\(notificationData\.url \|\| "\.\/", self\.registration\.scope\)/);
  // page: startInbox reads ?incoming_call= and shows the incoming screen (Accept stays a user tap)
  assert.match(calls, /notificationParams\.get\('incoming_call'\)/);
  assert.match(calls, /showIncomingCall\(result\.data\)/);
});

test('"Répondre" with a page open but the inbox not started falls back to the startup path, never during a call', () => {
  const guard = calls.indexOf("if(callState||callBusy||incoming)return;\n   if(!notificationBridge.show)");
  assert.ok(guard > 0, 'the active-call guard must run before the reload fallback');
  assert.match(calls, /if\(!notificationBridge\.show\)\{location\.href=location\.pathname\+'\?incoming_call='/);
});
test('JaaS join failures are surfaced and the accepted call is cleaned up after 20 seconds', () => {
  assert.match(calls, /state\.joinTimeout=setTimeout\(function\(\)/);
  assert.match(calls, /jaas-join-timeout/);
  assert.match(calls, /state\.conferenceJoined=true;if\(state\.joinTimeout\)\{clearTimeout\(state\.joinTimeout\);state\.joinTimeout=null\}/);
  assert.match(calls, /if\(s\.joinTimeout\)clearTimeout\(s\.joinTimeout\)/);
  assert.match(calls, /callDiag\('jaas-error'/);
});

test('video calls promote the remote participant to the large stage when JaaS supports it', () => {
  assert.match(calls, /state\.mode==='video'&&event&&typeof event\.id==='string'&&event\.id&&typeof jitsiApi\.setLargeVideoParticipant==='function'/);
  assert.match(calls, /jitsiApi\.setLargeVideoParticipant\(event\.id\)/);
});

test('JaaS diagnostics capture the iframe error code without exposing credentials', () => {
  assert.match(calls, /errorName=event&&typeof event\.name==='string'\?event\.name\.slice\(0,120\):'unknown'/);
  assert.match(calls, /callDiag\('jaas-error'/);
});

test('accepted calls are ended when the remote participant never joins', () => {
  assert.match(calls, /state\.remoteJoinTimeout=setTimeout\(function\(\)/);
  assert.match(calls, /jaas-remote-join-timeout/);
  assert.match(calls, /if\(s\.remoteJoinTimeout\)clearTimeout\(s\.remoteJoinTimeout\)/);
  assert.match(calls, /if\(state\.remoteJoinTimeout\)\{clearTimeout\(state\.remoteJoinTimeout\);state\.remoteJoinTimeout=null\}/);
});
