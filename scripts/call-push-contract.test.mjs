import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const callPush = readFileSync("supabase/functions/malachite-call-push/index.ts", "utf8");
const callsClient = readFileSync("calls.js", "utf8");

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
  assert.match(callsClient, /action:'notify',session_id:created\.id/);
});

test("call push uses the active project's VAPID keys and validates endpoints", () => {
  assert.match(callPush, /get_malachite_push_secrets/);
  assert.match(callPush, /isAllowedWebPushEndpoint/);
  assert.match(callPush, /status === 404 \|\| status === 410/);
  assert.match(callPush, /isStagingPreviewOrigin/);
});
