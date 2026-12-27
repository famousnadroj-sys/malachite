import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const calls = readFileSync("calls.js", "utf8");
const experience = readFileSync("malachite-user-experience.js", "utf8");

test("one notification permission opt-in also registers incoming-call push when calls are enabled", () => {
  assert.match(experience, /if \(messagePushEnabled\) \{[\s\S]*window\.malSyncCallPushSubscription\(\)/);
  assert.match(calls, /window\.malSyncCallPushSubscription=function\(\)/);
  assert.match(calls, /if\(!CALL_PROVIDER_ENABLED\)return Promise\.resolve\(false\)/);
  assert.match(calls, /return syncCallPushSubscription\(\)/);
});

test("call push synchronization reuses the already granted browser subscription without a second permission prompt", () => {
  assert.match(calls, /Notification\.permission!=='granted'/);
  assert.match(calls, /reg\.pushManager\.getSubscription\(\)/);
  assert.doesNotMatch(calls, /window\.malSyncCallPushSubscription=function\(\)[\s\S]{0,180}Notification\.requestPermission/);
});

test("chat alert banner is dismissed on click even if browser permission is unavailable", () => {
  assert.match(experience, /malChatPushPromptDismissedForCurrentUser/);
  assert.match(experience, /mal-chat-push-prompt-dismissed:' \+ user\.id/);
  assert.match(experience, /if \(chatPrompt\) chatPrompt\.remove\(\)/);
  assert.match(experience, /malEnableMessagePush\(false\)/);
});
