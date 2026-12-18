import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

function extractCallback(source, marker) {
  const markerAt = source.indexOf(marker);
  assert.notEqual(markerAt, -1, "auth callback marker must exist");
  const functionAt = source.indexOf("function", markerAt);
  const open = source.indexOf("{", functionAt);
  assert.notEqual(open, -1, "auth callback body must exist");
  let depth = 0;
  let quote = "";
  let lineComment = false;
  let blockComment = false;
  let escaped = false;
  for (let i = open; i < source.length; i++) {
    const c = source[i], next = source[i + 1];
    if (lineComment) { if (c === "\n") lineComment = false; continue; }
    if (blockComment) { if (c === "*" && next === "/") { blockComment = false; i++; } continue; }
    if (quote) {
      if (escaped) { escaped = false; continue; }
      if (c === "\\") { escaped = true; continue; }
      if (c === quote) quote = "";
      continue;
    }
    if (c === "/" && next === "/") { lineComment = true; i++; continue; }
    if (c === "/" && next === "*") { blockComment = true; i++; continue; }
    if (c === "'" || c === '"' || c === "`") { quote = c; continue; }
    if (c === "{") depth++;
    if (c === "}" && --depth === 0) return source.slice(functionAt, i + 1);
  }
  throw new Error("Unterminated auth callback body");
}

function makeWindow(queue) {
  return { setTimeout(fn) { queue.push(fn); return queue.length; } };
}
function makeSupabaseSpy(calls) {
  return new Proxy({}, {
    get(_target, method) {
      if (method === "then") return undefined;
      return (...args) => { calls.push({ method, args }); return {}; };
    }
  });
}
function flush(queue) {
  while (queue.length) queue.shift()();
}

const appSource = readFileSync(new URL("../app-core.js", import.meta.url), "utf8");
const callsSource = readFileSync(new URL("../calls.js", import.meta.url), "utf8");
const appCallback = extractCallback(appSource, "sb.auth.onAuthStateChange(function(e,s){");
const appTeardown = extractCallback(appSource, "function malTeardownMemberRuntime()");
const appRecovery = extractCallback(appSource, "function malRecoverInitialSession(session)");
const callsCallback = extractCallback(callsSource, "sb.auth.onAuthStateChange(function(event,session){");
const callsNotificationStarter = "async " + extractCallback(callsSource, "async function startUserNotifications(){");
const callsProviderStatus = "async " + extractCallback(callsSource, "async function refreshCallProviderStatus(force){");

function appHarness() {
  const queue = [], effects = [], supabase = [];
  const context = {
    window: makeWindow(queue),
    sb: makeSupabaseSpy(supabase),
    me: { id: "previous-user" }, loadedUid: null, profileListStatus: "ready",
    profilesLoadedAt: Date.now(), malStartupPending: true, malAuthBooted: false,
    malStartupMessage: "", malAuthRevision: 0,
    malAdminAuthorized: false, malAdminCheckedFor: null, malAdminLastConfirmedFor: null,
    mode: "app", open: "chat", msgs: ["old"], chatCursor: "cursor",
    chatCursorId: 2, chatCursorFor: "previous-user", lastSig: "old",
    tab: "home", fresh: false,
    timer: null, msgReconnectTimer: null, msgChannel: null,
    subOn: false, subUserId: null, msgRealtimeReady: false, msgReconnectAttempt: 0,
    clearInterval(id) { effects.push(["clearInterval", id]); },
    clearTimeout(id) { effects.push(["clearTimeout", id]); },
    stopBackgroundTaskTimers() { effects.push(["stopBackgroundTaskTimers"]); },
    malUpdateProgressStep(percent, message) { effects.push(["progress-step", percent, message]); },
    malUpdateProgressComplete(message) { effects.push(["progress-complete", message]); },
    stopPresence() { effects.push(["stopPresence"]); },
    closeTypingChannel() { effects.push(["closeTypingChannel"]); },
    resetMatchPollState() { effects.push(["resetMatchPollState"]); },
    malResetMatchViewState() { effects.push(["resetMatchViewState"]); },
    malResetSearchState() { effects.push(["resetSearchState"]); },
    malResetChatListState() { effects.push(["resetChatListState"]); },
    malCloseReceivedLikesModal() { effects.push(["closeReceivedLikesModal"]); },
    restoreMalView() { effects.push(["restoreMalView"]); },
    malRenderNavigation() { effects.push(["malRenderNavigation"]); },
    draw() { effects.push(["draw"]); },
    load() { effects.push(["load"]); return Promise.resolve(); },
    loadChat() { effects.push(["loadChat"]); },
    malAttachPendingSignupAvatar() { effects.push(["attachAvatar"]); return Promise.resolve(); },
    console: { warn() {} }, Date, Promise
  };
  context.malRecoverInitialSession = vm.runInNewContext("(" + appRecovery + ")", context);
  context.malTeardownMemberRuntime = vm.runInNewContext("(" + appTeardown + ")", context);
  const callback = vm.runInNewContext("(" + appCallback + ")", context);
  return { callback, queue, effects, supabase, context };
}

function callsHarness() {
  const queue = [], effects = [], supabase = [];
  const context = {
    window: makeWindow(queue),
    sb: makeSupabaseSpy(supabase),
    callInboxUserId: "previous-user", adminPaymentUserId: "previous-user",
    userNotificationChannel: null, userNotificationUserId: null, userNotificationPendingFor: null,
    callState: { id: "active-call" },
    stopCallInbox() { effects.push("stopCallInbox"); context.callInboxUserId = null; },
    stopPaymentRealtime() { effects.push("stopPaymentRealtime"); context.adminPaymentUserId = null; },
    finishCall() { effects.push("finishCall"); },
    startInbox() { effects.push("startInbox"); context.callInboxUserId = "next-user"; },
    startPaymentRealtime() { effects.push("startPaymentRealtime"); context.adminPaymentUserId = "next-user"; },
  };
  const callback = vm.runInNewContext("(" + callsCallback + ")", context);
  return { callback, queue, effects, supabase };
}

function notificationHarness(options = {}) {
  const events = [];
  const channel = {
    on() { events.push("on"); return this; },
    subscribe() { events.push("subscribe"); return this; }
  };
  const context = {
    me: { id: "user-a" },
    userNotificationChannel: null,
    userNotificationUserId: null,
    userNotificationPendingFor: null,
    sb: {
      async rpc() {
        events.push("expiry-rpc");
        if (options.rpcReject) throw new Error("expiry RPC unavailable");
        return { error: null };
      },
      channel(name) { events.push("channel:" + name); return channel; },
      removeChannel() { events.push("remove-channel"); }
    },
    window: {
      async malRefreshNotificationState() {
        events.push("refresh-notifications");
        if (options.refreshReject) throw new Error("notification refresh unavailable");
      }
    },
    console: { warn() {} },
    showUserNotification() {}
  };
  const start = vm.runInNewContext("(" + callsNotificationStarter + ")", context);
  return { start, context, events };
}

test("app INITIAL_SESSION without a user also defers the landing render", () => {
  const h = appHarness();
  h.callback("INITIAL_SESSION", null);
  assert.equal(h.context.me, null);
  assert.equal(h.queue.length, 1);
  assert.equal(h.effects.some(x => x[0] === "draw"), false);
  assert.equal(h.supabase.length, 0);
  flush(h.queue);
  assert.ok(h.effects.some(x => x[0] === "draw"), "landing view should render after the auth callback returns");
});

test("app INITIAL_SESSION runs the real recovery helper but defers rendering and profile queries", async () => {
  const h = appHarness();
  const session = { user: { id: "next-user" } };
  h.callback("INITIAL_SESSION", session);
  assert.equal(h.context.me.id, "next-user");
  assert.deepEqual(h.effects, [], "session restoration must not write to the service-worker update progress UI");
  assert.equal(h.queue.length, 1, "initial recovery must schedule its UI and profile work");
  assert.equal(h.effects.some(x => ["draw", "load", "restoreMalView", "malRenderNavigation"].includes(x[0])), false);
  assert.equal(h.supabase.length, 0, "no Supabase request may start inside INITIAL_SESSION recovery");
  flush(h.queue);
  assert.ok(h.effects.some(x => x[0] === "load"), "profile loading should begin only after the auth callback returns");
});

for (const event of ["SIGNED_IN", "SIGNED_OUT", "USER_UPDATED", "TOKEN_REFRESHED"]) {
  test("app " + event + " defers every lifecycle action until callback returns", async () => {
    const h = appHarness();
    const session = event === "SIGNED_OUT" ? null : { user: { id: "next-user" } };
    assert.doesNotThrow(() => h.callback(event, session));
    assert.deepEqual(h.effects, []);
    assert.equal(h.supabase.length, 0);
    assert.equal(h.queue.length, 1);
    flush(h.queue);
    await Promise.resolve();
    assert.ok(h.effects.length > 0, "deferred lifecycle should run");
    assert.ok(h.effects.some(x => x[0] === "closeReceivedLikesModal"), "account changes must close the previous member's Match modal");
    assert.ok(h.effects.some(x => x[0] === "resetMatchViewState"), "account changes must clear previous member Match state");
    assert.ok(h.effects.some(x => x[0] === "resetSearchState"), "account changes must clear previous member search cursor and filters");
    assert.ok(h.effects.some(x => x[0] === "resetChatListState"), "account changes must clear previous member conversations and pagination");
    if (event === "SIGNED_OUT") {
      assert.equal(h.effects.filter(x => x[0] === "stopPresence").length, 1, "presence must be stopped exactly once");
      assert.equal(h.effects.filter(x => x[0] === "closeTypingChannel").length, 1, "typing channel must be closed exactly once");
    }
    assert.equal(h.supabase.length, 0, "auth listener must not issue direct Supabase requests");
  });
}

test("app repeated auth notifications remain deferred independently", () => {
  const h = appHarness();
  const session = { user: { id: "next-user" } };
  h.callback("SIGNED_IN", session);
  h.callback("USER_UPDATED", session);
  assert.deepEqual(h.effects, []);
  assert.equal(h.queue.length, 2);
  flush(h.queue);
  assert.ok(h.effects.includes("load") || h.effects.some(x => x[0] === "load"));
});

for (const event of ["INITIAL_SESSION", "SIGNED_IN", "SIGNED_OUT", "USER_UPDATED", "TOKEN_REFRESHED"]) {
  test("calls.js " + event + " defers channel, RPC and call teardown work", () => {
    const h = callsHarness();
    const session = event === "SIGNED_OUT" ? null : { user: { id: "next-user" } };
    assert.doesNotThrow(() => h.callback(event, session));
    assert.deepEqual(h.effects, []);
    assert.equal(h.supabase.length, 0);
    assert.equal(h.queue.length, 1);
    flush(h.queue);
    assert.equal(h.supabase.length, 0, "listener must delegate work to lifecycle helpers after callback");
    assert.ok(h.effects.length > 0);
  });
}

test("calls.js repeated same-user notifications do not start a second inbox", () => {
  const h = callsHarness();
  const session = { user: { id: "next-user" } };
  h.callback("SIGNED_IN", session);
  h.callback("TOKEN_REFRESHED", session);
  assert.deepEqual(h.effects, []);
  flush(h.queue);
  assert.equal(h.effects.filter(x => x === "startInbox").length, 1);
});

test("user notifications still subscribe when entitlement expiry RPC fails", async () => {
  const h = notificationHarness({ rpcReject: true });
  await h.start();
  assert.equal(h.context.userNotificationUserId, "user-a");
  assert.ok(h.events.includes("subscribe"), "realtime subscription must not depend on the expiry RPC");
  assert.equal(h.context.userNotificationPendingFor, null);
});

test("user notifications still subscribe when notification-state refresh fails", async () => {
  const h = notificationHarness({ refreshReject: true });
  await h.start();
  assert.equal(h.context.userNotificationUserId, "user-a");
  assert.ok(h.events.includes("subscribe"), "realtime subscription must survive a failed state refresh");
  assert.equal(h.context.userNotificationPendingFor, null);
});

test("repeated user-notification startup is idempotent for the same user", async () => {
  const h = notificationHarness();
  await h.start();
  await h.start();
  assert.equal(h.events.filter(x => x === "subscribe").length, 1);
});

test("the regression guard detects a direct Supabase call before deferral", () => {
  for (const [callback, args, harness] of [
    [appCallback, ["SIGNED_IN", { user: { id: "next-user" } }], appHarness],
    [callsCallback, ["SIGNED_IN", { user: { id: "next-user" } }], callsHarness]
  ]) {
    const h = harness();
    const syncCalls = [];
    const instrumented = callback.replace(
      "window.setTimeout(function(){",
      "sb.rpc('regression-probe');window.setTimeout(function(){"
    );
    const badCallback = vm.runInNewContext("(" + instrumented + ")", {
      ...h.context, window: makeWindow([]), sb: makeSupabaseSpy(syncCalls)
    });
    assert.throws(() => {
      badCallback(...args);
      assert.equal(syncCalls.length, 0, "synchronous Supabase access must be rejected");
    }, /synchronous Supabase access must be rejected/);
    assert.equal(syncCalls[0].method, "rpc");
  }
});


test("calls.js preserves the forced-refresh argument through its navigation wrapper", () => {
  assert.match(callsSource, /window\.go=function\(t,forceRefresh\)\{originalGo\(t,forceRefresh\)/);
});

test("call-provider status checks coalesce concurrent navigation triggers and cache success", async () => {
  let resolveInvoke;
  let invocations = 0;
  const invokePromise = new Promise(resolve => { resolveInvoke = resolve; });
  const context = {
    me: { id: "user-a" },
    malCallBoundedRequest(request) { return Promise.resolve(request); },
    callProviderStatusPromise: null,
    callProviderStatusFor: null,
    callProviderStatusCheckedAt: 0,
    callProviderStatusResult: false,
    sb: { functions: { invoke() { invocations++; return invokePromise; } } },
    window: { CALL_PROVIDER_ENABLED: false, MAL_PAYMENTS_ENABLED: false },
    CALL_PROVIDER_ENABLED: false,
    JAAS_PUBLIC_APP_ID: "",
    jaasEdgeWarmAt: 0,
    PRIX: {},
    tab: "home",
    startInbox() {},
    stopCallInbox() {},
    draw() {},
    console: { warn() {} },
    Date,
    Promise
  };
  const refresh = vm.runInNewContext("(" + callsProviderStatus + ")", context);
  const first = refresh();
  const second = refresh();
  await Promise.resolve();
  assert.equal(invocations, 1, "parallel navigation triggers must share one provider request");
  resolveInvoke({ error: null, data: { enabled: true, configured: true, app_id: "vpaas-magic-cookie-" + "a".repeat(32) } });
  assert.deepEqual(await Promise.all([first, second]), [true, true]);
  assert.equal(await refresh(), true, "a successful status check should be reused during its cooldown");
  assert.equal(invocations, 1, "a cached successful status must not issue another request");
});


test("sign-out runtime teardown releases member channels, timers and subscription flags", () => {
  const teardown = extractCallback(appSource, "function malTeardownMemberRuntime()");
  const calls = [];
  const sandbox = {
    stopBackgroundTaskTimers() { calls.push("background"); },
    stopPresence() { calls.push("presence"); },
    closeTypingChannel() { calls.push("typing"); },
    clearInterval(id) { calls.push("interval:" + id); },
    clearTimeout(id) { calls.push("timeout:" + id); },
    sb: { removeChannel(channel) { calls.push("channel:" + channel); } },
    console: { warn() {} }, timer: 7, msgReconnectTimer: 9, msgChannel: "messages",
    subOn: true, subUserId: "member-1", msgRealtimeReady: true, msgReconnectAttempt: 3
  };
  vm.runInNewContext("(" + teardown + ")()", sandbox);
  assert.deepEqual(calls, ["background", "presence", "typing", "interval:7", "timeout:9", "channel:messages"]);
  assert.equal(sandbox.timer, null);
  assert.equal(sandbox.msgReconnectTimer, null);
  assert.equal(sandbox.msgChannel, null);
  assert.equal(sandbox.subOn, false);
  assert.equal(sandbox.subUserId, null);
  assert.equal(sandbox.msgRealtimeReady, false);
  assert.equal(sandbox.msgReconnectAttempt, 0);
});
