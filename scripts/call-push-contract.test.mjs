import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const callPush = readFileSync("supabase/functions/malachite-call-push/index.ts", "utf8");
const callsClient = readFileSync("calls.js", "utf8");
const dispatchMigration = readFileSync("supabase/migrations/20261227205353_rate_limit_call_push_dispatch.sql", "utf8");

test("incoming call push can only be sent by the owner of a pending, unexpired call session", () => {
  assert.match(callPush, /body\.action !== "notify"/);
  assert.match(callPush, /session\.caller_id !== auth\.user\.id/);
  assert.match(callPush, /session\.status !== "pending"/);
  assert.match(callPush, /new Date\(session\.expires_at\)\.getTime\(\) <= Date\.now\(\)/);
  assert.match(callPush, /\.eq\("user_id", session\.callee_id\)/);
});

test("incoming call notification uses the recipient's call subscription and actionable payload", () => {
  assert.match(callPush, /type: "incoming_call"/);
  assert.match(callPush, /call_session_id: session\.id/);
  assert.match(callPush, /incoming_call=/);
  assert.match(callPush, /webpush\.sendNotification/);
  assert.match(callsClient, /dispatchIncomingCallPushWithRetry\(created\.id,uid,created\.expires_at,1\)/);
  assert.match(callsClient, /action:'notify',session_id:sessionId/);
});

test("call push uses the active project's VAPID keys and validates endpoints", () => {
  assert.match(callPush, /get_malachite_push_secrets/);
  assert.match(callPush, /isAllowedWebPushEndpoint/);
  assert.match(callPush, /status === 404 \|\| status === 410/);
  assert.match(callPush, /isStagingPreviewOrigin/);
});

test("incoming call push is rate-limited and marked sent to prevent duplicate rings", () => {
  assert.match(dispatchMigration, /push_attempts < 3/);
  assert.match(dispatchMigration, /interval '30 seconds'/);
  assert.match(callPush, /claim_call_push_dispatch/);
  assert.match(callPush, /push_sent_at/);
  assert.match(callPush, /already_sent_or_rate_limited/);
});

test("transient call push failures retry only while the call is still ringing", () => {
  assert.match(callsClient, /function dispatchIncomingCallPushWithRetry/);
  assert.match(callsClient, /callState\.status!=='pending'/);
  assert.match(callsClient, /attempt<3/);
  assert.match(callsClient, /31000/);
  assert.match(callsClient, /failed>0&&sent===0/);
  assert.match(callsClient, /dispatchIncomingCallPushWithRetry\(created\.id,uid,created\.expires_at,1\)/);
});
