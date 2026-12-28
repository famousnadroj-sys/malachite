import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const worker = readFileSync('sw.js', 'utf8');
const app = readFileSync('app-core.js', 'utf8');
const ux = readFileSync('malachite-user-experience.js', 'utf8');
const push = readFileSync('malachite-message-push.js', 'utf8');
const edge = readFileSync('supabase/functions/malachite-message-push/index.ts', 'utf8');
const migration = readFileSync('supabase/migrations/20261221130000_member_message_push.sql', 'utf8');

test('message push notifications extend the existing worker without replacing call notifications', () => {
  assert.match(worker, /const isMessage = data\.type === "message"/);
  assert.match(worker, /Ouvrir la conversation/);
  assert.match(worker, /const CACHE = ["']malachite-static-v\d+["'];/);
  assert.match(worker, /malachite-message-push\.js/);
  assert.match(worker, /incoming_call/);
  assert.match(worker, /catch \(_\) \{\s*break;/);
});
test('push activation is explicit and account-scoped, using a dedicated message subscription endpoint', () => {
  assert.match(push, /currentUserId\(\)/);
  assert.match(push, /sameUser\(userId\)/);
  assert.match(push, /malachite-message-push/);
  assert.doesNotMatch(push, /malachite-call-push/);
  assert.match(push, /pushManager\.subscribe/);
  assert.match(push, /function \(silent\)/);
  assert.match(push, /malSyncMessagePushForCurrentUser/);
  assert.match(app, /malSyncMessagePushForCurrentUser/);
  assert.match(ux, /malMessagePushEnabled/);
  assert.match(ux, /message_push_enabled/);
  assert.match(ux, /malActivateMessagePushFromChat/);
  assert.match(app, /malChatPushPromptStatus/);
});
test('message notifications never expose private message text', () => {
  assert.match(edge, /select\("id,de,a,media_type"\)/);
  assert.match(edge, /T’a envoyé un message/);
  assert.doesNotMatch(edge, /message\.texte/);
  assert.match(edge, /message_push_enabled !== true/);
  assert.match(edge, /authData\.user\.id/);
  assert.match(edge, /auth\.getUser\(token\)/);
  assert.match(edge, /message_push_subscriptions/);
  assert.doesNotMatch(edge, /call_push_subscriptions/);
  assert.match(edge, /TTL: 2419200/);
  assert.match(edge, /appSettings\.notif_sound === false/);
  assert.match(edge, /appSettings\.notif_vibration === false/);
  assert.match(worker, /const isNotification = data\.type === "notification"/);
  assert.match(worker, /silent: \(isMessage \|\| isNotification\) \? data\.silent === true : false/);
  assert.match(worker, /notification_id: data\.notification_id \|\| null/);
  assert.match(worker, /action_type: data\.action_type \|\| null/);
  assert.match(worker, /action_id: data\.action_id \|\| null/);
});
test('delivery is recipient-scoped, idempotent and retried', () => {
  assert.match(edge, /\.eq\("user_id", message\.a\)/);
  assert.match(edge, /claim_message_push/);
  assert.match(migration, /message_push_subscriptions/);
  assert.match(migration, /primary key references public\.messages\(id\)/);
  assert.doesNotMatch(migration, /call_push_subscriptions/);
  assert.match(migration, /attempts < 12/);
  assert.match(migration, /vault\.decrypted_secrets/);
  assert.match(migration, /cron\.schedule/);
  assert.match(migration, /revoke all on table public\.message_push_queue from public, anon, authenticated/);
});
test('generic member notifications are claimed once, respect opt-in and deep-link Stories', () => {
  assert.match(edge, /body\.action === "notification"/);
  assert.match(edge, /claim_user_notification_push/);
  assert.match(edge, /notification\.kind === "message_received"/);
  assert.match(edge, /appSettings\.message_push_enabled !== true/);
  assert.match(edge, /notification\.action_type === "story"/);
  assert.match(edge, /open_story=/);
  assert.match(edge, /notification_id: notification\.id/);
  assert.match(edge, /action_type: notification\.action_type \|\| null/);
  assert.match(edge, /release\("temporary_notification_push_delivery_failure"\)/);
  assert.doesNotMatch(edge, /notification\.texte/);
});
test('notification deep links restore the authenticated conversation', () => {
  assert.match(edge, /open_chat=/);
  assert.match(app, /params\.get\('open_chat'\)/);
  assert.match(app, /tab='chat';open=requestedChat/);
  assert.match(app, /history\.replaceState/);
});
