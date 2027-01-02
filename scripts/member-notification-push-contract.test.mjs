import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const edge = readFileSync('supabase/functions/malachite-message-push/index.ts', 'utf8');
const migration = readFileSync('supabase/migrations/20261227224351_member_notification_push_queue.sql', 'utf8');
const worker = readFileSync('sw.js', 'utf8');

test('member notification push has a server-authenticated queue dispatch path', () => {
  assert.match(edge, /body\.action === "notification"/);
  assert.match(edge, /claim_user_notification_push/);
  assert.match(edge, /user_notification_push_queue/);
  assert.match(edge, /user_notifications/);
  assert.match(edge, /message_push_subscriptions/);
  assert.match(edge, /get_malachite_push_secrets/);
  assert.match(edge, /message_push_enabled !== true/);
  assert.match(edge, /isAllowedWebPushEndpoint/);
});

test('database notification enqueue and service worker agree on the notification event contract', () => {
  assert.match(migration, /'notification_id',\s*NEW\.id/);
  assert.match(migration, /'action','notification'/);
  assert.match(worker, /const isNotification = data\.type === "notification"/);
  assert.match(worker, /notification_id/);
  assert.match(worker, /notification_kind/);
});
