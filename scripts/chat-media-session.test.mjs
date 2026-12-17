import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('app-core.js', 'utf8');
const callSource = readFileSync('calls.js', 'utf8');

test('chat media sends capture the initiating account and use it as message sender', () => {
  const start = source.indexOf('async function sendChatMediaFast');
  const end = source.indexOf('var malTusLoadPromise', start);
  assert.ok(start >= 0 && end > start);
  const block = source.slice(start, end);
  assert.match(block, /var uid=me&&me\.id,target=open/);
  assert.match(block, /de:uid,a:target/);
  assert.match(block, /insert\(\{de:uid,a:target/);
  assert.match(block, /\.eq\('de',uid\)/);
});

test('media optimization, upload, insert recovery and UI updates stop on account changes', () => {
  const start = source.indexOf('async function sendChatMediaFast');
  const end = source.indexOf('var malTusLoadPromise', start);
  const block = source.slice(start, end);
  assert.ok((block.match(/!me\|\|me\.id!==uid/g) || []).length >= 6);
  assert.match(block, /await compressChatImage\(file\);if\(!me\|\|me\.id!==uid\)/);
  assert.match(block, /await uploadChatAsset\(path,uploadFile,uploadMime,uid\);uploaded=true/);
  assert.match(block, /if\(result\.error\)\{\n   if\(!me\|\|me\.id!==uid\)/);
  assert.match(block, /if\(!me\|\|me\.id!==uid\|\|open!==target\)/);
  assert.match(block, /if\(!me\|\|me\.id!==uid\|\|open!==target\)return/);
});

test('large and small media uploads verify the initiating session', () => {
  const start = source.indexOf('async function uploadChatAsset');
  const end = source.indexOf('function setChatUploadStatus', start);
  const block = source.slice(start, end);
  assert.match(block, /async function uploadChatAsset\(path,file,forcedType,expectedUid\)/);
  assert.match(block, /if\(!uid\|\|!me\|\|me\.id!==uid\)/);
  assert.match(block, /if\(!me\|\|me\.id!==uid\)\{await malRequestResult\(sb\.storage\.from\('chat-media'\)\.remove\(\[path\]\),5000,'Nettoyage du média'\);throw new Error\('La session a changé pendant le transfert/);
  assert.match(block, /session\.user\.id!==uid/);
  assert.match(block, /upload\.abort\(true\)/);
  assert.match(block, /if\(!me\|\|me\.id!==uid\)\{reject\(new Error\('La session a changé pendant le transfert/);
});

test('pending media previews and object URLs are discarded after a chat or session change', () => {
  const start = source.indexOf('async function sendChatMediaFast');
  const end = source.indexOf('var malTusLoadPromise', start);
  const block = source.slice(start, end);
  assert.match(block, /function discardPending\(\)\{if\(temp\)msgs=msgs\.filter/);
  assert.match(block, /if\(!me\|\|me\.id!==uid\)\{discardPending\(\);return null\}/);
  assert.match(block, /\}catch\(error\)\{\n  discardPending\(\);/);
});

test('voice recording is stopped and discarded when its account session changes', () => {
  const start = source.indexOf('async function recStart(){');
  const end = source.indexOf('function recStop(c)', start);
  const block = source.slice(start, end);
  assert.match(block, /var uid=me&&me\.id,target=open/);
  assert.match(block, /window\.malVoiceRecordingUserId=uid/);
  assert.match(block, /if\(!rcancel&&chunks\.length&&me&&me\.id===uid&&open===target\)sendAudio/);
  assert.match(block, /mr\.onerror=function\(\)\{stream\.getTracks\(\)\.forEach[\s\S]*?if\(!me\|\|me\.id!==uid\)return/);
  assert.match(callSource, /var recordingUid=window\.malVoiceRecordingUserId;if\(recordingUid&&\(!next\|\|next\.id!==recordingUid\)&&typeof window\.recStop==='function'\)window\.recStop\(true\)/);
});

test('notification-linked message and block actions stop on session changes', () => {
  assert.match(source, /async function openLinkedMessage\(userId,messageId\)\{\n var uid=me&&me\.id/);
  assert.match(source, /async function openLinkedMessage[\s\S]*?\.or\('and\(de\.eq\.'\+uid/);
  assert.match(source, /async function openLinkedMessage[\s\S]*?if\(!me\|\|me\.id!==uid\)return/);
  assert.match(source, /async function toggleBlock\(id\)\{var uid=me&&me\.id/);
  assert.match(source, /\.eq\('user_id',uid\)\.eq\('cible',id\)/);
  assert.match(source, /if\(!me\|\|me\.id!==uid\)return;var r=await malRequestResult\(isBlocked\?sb\.from\('blocages'\)/);
});

test('realtime receipt events after logout are ignored and read updates recheck identity', () => {
  assert.match(source, /function handleReceiptEvent\(payload\)\{\n var row=payload&&payload\.new;if\(!row\|\|!me\|\|row\.sender_id!==me\.id\)return/);
  assert.match(source, /var upd=await malRequestResult\(sb\.from\('message_receipts'\)\.update[\s\S]*?if\(!me\|\|me\.id!==uid\)return;\n  if\(upd\.error\)/);
});
