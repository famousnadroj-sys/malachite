import test from "node:test";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import runtime from "../call-runtime.js";

const appId = "vpaas-magic-cookie-0123456789abcdef0123456789abcdef";
const roomName = appId + "/Malachite-0123456789abcdef0123456789abcdef";

test("JaaS SDK URL is scoped to the authenticated AppID", () => {
  assert.equal(runtime.jaasAppIdFromRoomName(roomName), appId);
  assert.equal(runtime.jaasApiScriptUrl(appId), "https://8x8.vc/" + appId + "/external_api.js");
});

test("rejects malformed AppID or room path before loading external code", () => {
  assert.throws(() => runtime.jaasApiScriptUrl("8x8.vc"));
  assert.throws(() => runtime.jaasAppIdFromRoomName("vpaas-magic-cookie-invalid/room"));
  assert.throws(() => runtime.jaasAppIdFromRoomName(roomName + "/extra"));
});

test("distinguishes permission denial, pending media initialization, device absence and mute", () => {
  assert.equal(runtime.classifyMediaState("denied", false, true), "permission-denied");
  assert.equal(runtime.classifyMediaState("prompt", false, true), "permission-pending-or-initializing");
  assert.equal(runtime.classifyMediaState("unknown", false, false), "permission-pending-or-initializing");
  assert.equal(runtime.classifyMediaState("granted", false, false), "device-unavailable");
  assert.equal(runtime.classifyMediaState("granted", true, true), "muted");
  assert.equal(runtime.classifyMediaState("granted", true, false), "ready");
});

test("media control only reports sending after outbound RTP is observed", () => {
  assert.equal(runtime.classifyLocalTransport(true, true, 12), "muted");
  assert.equal(runtime.classifyLocalTransport(false, false, 12), "unavailable");
  assert.equal(runtime.classifyLocalTransport(false, true, 0), "awaiting-rtp");
  assert.equal(runtime.classifyLocalTransport(false, true, 8.5), "sending");
});

test("remote media is confirmed only by inbound RTP or decoded video frames", () => {
  assert.equal(runtime.classifyRemoteTransport(0, 0), "awaiting-rtp");
  assert.equal(runtime.classifyRemoteTransport(14, 0), "received");
  assert.equal(runtime.classifyRemoteTransport(0, 1), "received");
});

test("media statistics must be recent before a transport state can be trusted", () => {
  assert.equal(runtime.isMediaStatsFresh(10000, 15000, 7000), true);
  assert.equal(runtime.isMediaStatsFresh(10000, 18001, 7000), false);
  assert.equal(runtime.isMediaStatsFresh(0, 15000, 7000), false);
  assert.equal(runtime.isMediaStatsFresh(20000, 15000, 7000), false);
});

test("Jitsi operation timeout rejects a promise that never settles", async () => {
  await assert.rejects(
    runtime.withTimeout(() => new Promise(() => {}), 25, "Jitsi read timed out"),
    /Jitsi read timed out/
  );
});

test("Jitsi operation timeout preserves a successful result and clears its timer", async () => {
  assert.equal(await runtime.withTimeout(async () => true, 100, "unexpected timeout"), true);
});

test("media mute confirmation resolves after a delayed Jitsi state change", async () => {
  let muted = false;
  let listener;
  const pending = runtime.waitForMediaMuteState(
    async () => muted,
    (notify) => { listener = notify; return () => { listener = undefined; }; },
    true, 250, 10
  );
  await new Promise(resolve => setTimeout(resolve, 35));
  muted = true;
  listener();
  assert.equal(await pending, true);
  assert.equal(listener, undefined);
});

test("media mute confirmation falls back to polling when no event arrives", async () => {
  let muted = false;
  const pending = runtime.waitForMediaMuteState(async () => muted, null, true, 250, 8);
  setTimeout(() => { muted = true; }, 30);
  assert.equal(await pending, true);
});

test("media mute confirmation times out and releases its event listener", async () => {
  let listener;
  const pending = runtime.waitForMediaMuteState(
    async () => false,
    (notify) => { listener = notify; return () => { listener = undefined; }; },
    true, 35, 5
  );
  assert.equal(await pending, false);
  assert.equal(listener, undefined);
});

test("media mute confirmation times out when the state reader fails", async () => {
  const pending = runtime.waitForMediaMuteState(async () => { throw new Error("Jitsi unavailable"); }, null, true, 25, 5);
  assert.equal(await pending, false);
});

test("Android call notification Refuser routes to the authenticated rejection handler", async () => {
  const handlers = {};
  let opened = "";
  const context = {
    URL,
    self: {
      registration: { scope: "https://famousnadroj-sys.github.io/malachite/" },
      addEventListener: (name, handler) => { handlers[name] = handler; },
      clients: {
        matchAll: async () => [],
        openWindow: async (url) => { opened = url; }
      }
    }
  };
  vm.runInNewContext(readFileSync(new URL("../sw.js", import.meta.url), "utf8"), context);
  const id = "123e4567-e89b-42d3-a456-426614174000";
  let pending;
  handlers.notificationclick({
    action: "reject",
    notification: {
      data: { type: "incoming_call", call_session_id: id, url: "./?incoming_call=" + id },
      close() {}
    },
    waitUntil: (promise) => { pending = promise; }
  });
  await pending;
  const result = new URL(opened);
  assert.equal(result.searchParams.get("incoming_call"), id);
  assert.equal(result.searchParams.get("incoming_action"), "reject");
});

test("Android call notification answer opens the call without rejecting it", async () => {
  const handlers = {};
  let opened = "";
  const context = {
    URL,
    self: {
      registration: { scope: "https://famousnadroj-sys.github.io/malachite/" },
      addEventListener: (name, handler) => { handlers[name] = handler; },
      clients: { matchAll: async () => [], openWindow: async (url) => { opened = url; } }
    }
  };
  vm.runInNewContext(readFileSync(new URL("../sw.js", import.meta.url), "utf8"), context);
  const id = "123e4567-e89b-42d3-a456-426614174000";
  let pending;
  handlers.notificationclick({
    action: "answer",
    notification: { data: { type: "incoming_call", call_session_id: id, url: "./?incoming_call=" + id }, close() {} },
    waitUntil: (promise) => { pending = promise; }
  });
  await pending;
  const result = new URL(opened);
  assert.equal(result.searchParams.get("incoming_call"), id);
  assert.equal(result.searchParams.has("incoming_action"), false);
});

test("automatic microphone unmute waits for confirmed unmuted state",async()=>{let muted=true,commands=0;const result=await runtime.ensureMediaUnmuted(async()=>muted,async()=>{commands++;muted=false;},async()=>muted===false,()=>true,100);assert.equal(result,"unmuted");assert.equal(commands,1);});
test("automatic microphone unmute respects a manual change before issuing a command",async()=>{let commands=0;const result=await runtime.ensureMediaUnmuted(async()=>true,async()=>{commands++;},async()=>true,()=>false,100);assert.equal(result,"manual-change");assert.equal(commands,0);});
test("automatic microphone unmute does not claim success without state confirmation",async()=>{await assert.rejects(runtime.ensureMediaUnmuted(async()=>true,async()=>{},async()=>false,()=>true,30),/Microphone unmute state was not confirmed/);});

test("speaker control prefers the matching earpiece and loudspeaker pair", () => {
  const devices = [
    { deviceId: "default", label: "Default" },
    { deviceId: "receiver-1", label: "Headset earpiece" },
    { deviceId: "speaker-1", label: "Speakerphone" }
  ];
  assert.equal(runtime.chooseAlternateAudioOutput(devices, "default").deviceId, "speaker-1");
  assert.equal(runtime.chooseAlternateAudioOutput(devices, "receiver-1").deviceId, "speaker-1");
  assert.equal(runtime.chooseAlternateAudioOutput(devices, "speaker-1").deviceId, "receiver-1");
  assert.equal(runtime.chooseAlternateAudioOutput([{ deviceId: "default" }, { deviceId: "only" }], "default"), null);
});

test("Jitsi call config explicitly keeps browser echo cancellation and audio processing enabled", () => {
  const calls = readFileSync(new URL("../calls.js", import.meta.url), "utf8");
  assert.match(calls, /disableAEC:false/);
  assert.match(calls, /disableAGC:false/);
  assert.match(calls, /disableNS:false/);
  assert.match(calls, /disableAP:false/);
  assert.doesNotMatch(calls, /audioQuality:\s*\{\s*stereo:\s*true/);
});

test("web speaker switching never changes the microphone input or invokes a native bridge", () => {
  const calls = readFileSync(new URL("../calls.js", import.meta.url), "utf8");
  assert.equal(calls.includes("setAudioInputDevice("), false);
  assert.equal(calls.includes("MalachiteAudio"), false);
  assert.equal(calls.includes("malNativeAudio("), false);
  assert.match(calls, /api\.setAudioOutputDevice\(target\.label\|\|'',target\.deviceId\)/);
  assert.match(calls, /audioOutputDevices\.length<2/);
});

test("audio availability retries automatic microphone activation without overriding manual mute intent", () => {
  const calls = readFileSync(new URL("../calls.js", import.meta.url), "utf8");
  assert.ok(calls.includes("if(event&&event.available===true)requestCallMicAutoUnmute(jitsiApi,state.id)"));
  assert.ok(calls.includes("function requestCallMicAutoUnmute(api,callId)"));
  assert.ok(calls.includes("callMicManuallyChanged)return"));
  assert.ok(calls.includes("if(callMicAutoUnmuteRetryId===callId)"));
});

test("audio output device refresh ignores results from a replaced call session", () => {
  const calls = readFileSync(new URL("../calls.js", import.meta.url), "utf8");
  assert.match(calls, /var api=jitsiApi,callId=callState&&callState\.id/);
  assert.match(calls, /function isCurrentCall\(\)\{return jitsiApi===api&&!!callState&&callState\.id===callId\}/);
  assert.match(calls, /if\(!isCurrentCall\(\)\)return;/);
});

test("speaker selection and explicit output selection stop after the call session changes", () => {
  const calls = readFileSync(new URL("../calls.js", import.meta.url), "utf8");
  assert.match(calls, /await api\.setAudioOutputDevice\(target\.label\|\|'',target\.deviceId\);\s*if\(!isCurrentCall\(\)\)return;/);
  assert.match(calls, /await api\.setAudioOutputDevice\(device\.label\|\|'',device\.deviceId\);\s*if\(jitsiApi!==api\|\|!callState\|\|callState\.id!==callId\)return;/);
});

test("Jitsi event listeners are scoped to the exact active call and API instance", () => {
  const calls = readFileSync(new URL("../calls.js", import.meta.url), "utf8");
  assert.match(calls, /function isCurrentConference\(\)\{return !!me&&me\.id===uid&&jitsiApi===callApi&&!!callState&&callState\.id===state\.id\}/);
  assert.match(calls, /remoteLeaveTimer=setTimeout\(function\(\)\{if\(!isCurrentConference\(\)\)return;remoteLeaveTimer=null;/);
  const listenerLines = calls.split("\n").filter(line => line.includes("jitsiApi.addListener("));
  assert.ok(listenerLines.length >= 10);
  for (const line of listenerLines) {
    assert.match(line, /if\(!isCurrentConference\(\)\)return/);
  }
});

test("a stale Jitsi join failure cannot finish a newer call session", () => {
  const calls = readFileSync(new URL("../calls.js", import.meta.url), "utf8");
  assert.match(calls, /\}catch\(e\)\{\s*if\(!me\|\|me\.id!==uid\|\|!callState\|\|callState\.id!==state\.id\)return;\s*console\.error\('Connexion Jitsi Malachite',e\)/);
});

test("asynchronous RTP and media-status reads cannot overwrite a replacement call", () => {
  const calls = readFileSync(new URL("../calls.js", import.meta.url), "utf8");
  assert.match(calls, /function isCurrentCall\(\)\{return jitsiApi===api&&!!callState&&callState\.id===callId\}/);
  assert.match(calls, /var stats=await api\.getConnectionStats\(\);\s*if\(!isCurrentCall\(\)\)return;/);
  assert.match(calls, /var values=await Promise\.all\(\[api\.isAudioMuted\(\),api\.isAudioAvailable\(\),api\.getRoomsInfo\(\),api\.isVideoMuted\(\),api\.isVideoAvailable\(\)\]\);\s*if\(!isCurrentCall\(\)\)return;/);
  assert.match(calls, /finally\{if\(isCurrentCall\(\)\)\{callMediaStatsBusy=false;updateCallAudioStatus\(\)\}\}/);
  assert.match(calls, /var timer=null;[\s\S]*?clearInterval\(timer\);if\(callMediaStatsTimer===timer\)callMediaStatsTimer=null/);
});

test("manual microphone and camera controls cannot update a replacement call", () => {
  const calls = readFileSync(new URL("../calls.js", import.meta.url), "utf8");
  assert.match(calls, /window\.malToggleMic=async function\(\)\{\s*var api=jitsiApi,callId=callState&&callState\.id;\s*function isCurrentCall\(\)\{return jitsiApi===api&&!!callState&&callState\.id===callId\}/);
  assert.match(calls, /window\.malToggleCamera=async function\(\)\{\s*var api=jitsiApi,callId=callState&&callState\.id;\s*function isCurrentCall\(\)\{return jitsiApi===api&&!!callState&&callState\.id===callId\}/);
  assert.match(calls, /finally\{if\(isCurrentCall\(\)\)\{callMicToggleBusy=false/);
  assert.match(calls, /finally\{if\(isCurrentCall\(\)\)\{callCameraToggleBusy=false/);
  assert.match(calls, /setTimeout\(function\(\)\{if\(isCurrentCall\(\)\)Promise\.resolve\(\)\.then\(updateCallAudioStatus\)/);
});

test("server call-status polling cannot clear or mutate a replacement session", () => {
  const calls = readFileSync(new URL("../calls.js", import.meta.url), "utf8");
  assert.match(calls, /function startCallStatusPolling\(id\)\{\s*var uid=me&&me\.id;if\(!uid\|\|!callState\|\|\(callState\.caller_id!==uid&&callState\.callee_id!==uid\)\)return;\s*if\(callStatusPollTimer\)clearInterval\(callStatusPollTimer\);\s*var busy=false,timer=null/);
  assert.match(calls, /if\(!me\|\|me\.id!==uid\|\|!callState\|\|callState\.id!==id\|\|\(callState\.caller_id!==uid&&callState\.callee_id!==uid\)\)\{if\(timer!==null\)clearInterval\(timer\);if\(callStatusPollTimer===timer\)callStatusPollTimer=null;return\}/);
  assert.match(calls, /var current=await malCallBoundedRequest\(sb\.from\('call_sessions'\)[\s\S]*?if\(!me\|\|me\.id!==uid\|\|!callState\|\|callState\.id!==id\|\|\(callState\.caller_id!==uid&&callState\.callee_id!==uid\)\)return;/);
  assert.match(calls, /finally\{if\(me&&me\.id===uid&&callState&&callState\.id===id&&\(callState\.caller_id===uid\|\|callState\.callee_id===uid\)\)busy=false\}/);
});

test("a delayed pending-call expiry response cannot terminate a newer call", () => {
  const calls = readFileSync(new URL("../calls.js", import.meta.url), "utf8");
  assert.match(calls, /var result=await malCallBoundedRequest\(sb\.rpc\('update_my_call_session_status',\{p_id:id,p_status:'expired'\}\),8000,'Expiration de l’appel'\);\s*if\(!me\|\|me\.id!==uid\|\|!callState\|\|callState\.id!==id\)return;\s*if\(result\.error\)throw result\.error;\s*var latest=/);
});

test("call-test preview builds an isolated staging artifact without deploying over production Pages", () => {
  const workflow = readFileSync(new URL("../.github/workflows/deploy-call-test-preview.yml", import.meta.url), "utf8");
  assert.ok(workflow.includes("ref: main"));
  assert.ok(workflow.includes("path: public-source"));
  assert.ok(workflow.includes("ref: ${{ github.sha }}"));
  assert.ok(workflow.includes("path: candidate-source"));
  assert.ok(workflow.includes("git fetch --no-tags origin main"));
  assert.ok(workflow.includes("noindex,nofollow"));
  assert.ok(workflow.includes("STAGING_SUPABASE_REF: sbawknyxcjslvhknomkd"));
  assert.ok(workflow.includes("actions/upload-artifact@v4"));
  assert.ok(workflow.includes("name: malachite-isolated-call-test"));
  assert.ok(workflow.includes("path: _site/call-test"));
  assert.ok(!workflow.includes("actions/deploy-pages"));
  assert.ok(!workflow.includes("pages: write"));
  assert.ok(!workflow.includes("name: github-pages"));
  assert.doesNotMatch(workflow, /1342dd7954416e41cdea031bee2b5fd500c2cc28|f0c7921b5cc64e8804d57b1371ac8048b6524fbb|20261207-android-media-v8/);
});

test("call offers never advertise a paid call pass while payments are disabled", () => {
  const calls = readFileSync(new URL("../calls.js", import.meta.url), "utf8");
  assert.match(calls, /PRIX\.Appels=window\.MAL_PAYMENTS_ENABLED===true\?'1 \$ \/ 7 jours':'Inclus dans Premium'/);
  assert.match(calls, /Les appels sont inclus dans Premium\. Le Pass Appels est temporairement indisponible, car les paiements sont désactivés\./);
  assert.doesNotMatch(calls, /Les appels sont inclus dans Premium ou accessibles avec le Pass Appels/);
});

test("JaaS SDK is loaded only when an authenticated call session is joined", () => {
  const calls = readFileSync(new URL("../calls.js", import.meta.url), "utf8");
  assert.doesNotMatch(calls, /JAAS_PUBLIC_APP_ID=['"]vpaas-magic-cookie-/);
  assert.match(calls, /JAAS_PUBLIC_APP_ID=result\.data\.app_id/);
  assert.match(calls, /function preloadJitsiSdk\(\)/);
  assert.match(calls, /startRingtone\(\);preloadJitsiSdk\(\)/);
  assert.match(calls, /callBusy=true;preloadJitsiSdk\(\)/);
  assert.match(calls, /if\(window\.JitsiMeetExternalAPI\)\{if\(jaasSdkAppId!==appId\)/);
  assert.match(calls, /jaasAppIdFromRoomName\(tokenResult\.data\.roomName\)[\s\S]*?await loadJitsi\(jaasAppId\)/);
});


test("call notification actions message the existing app instead of reloading an active call", async () => {
  const handlers = {};
  const id = "123e4567-e89b-42d3-a456-426614174000";
  let message = null;
  let focused = 0;
  let navigated = 0;
  let opened = "";
  const client = {
    url: "https://famousnadroj-sys.github.io/malachite/",
    postMessage(value) { message = value; },
    focus() { focused += 1; return Promise.resolve(); },
    navigate() { navigated += 1; return Promise.resolve(); },
  };
  const context = {
    URL,
    self: {
      registration: { scope: "https://famousnadroj-sys.github.io/malachite/" },
      addEventListener(name, handler) { handlers[name] = handler; },
      clients: {
        matchAll: async () => [client],
        openWindow: async (url) => { opened = url; },
      },
    },
  };
  vm.runInNewContext(readFileSync(new URL("../sw.js", import.meta.url), "utf8"), context);
  let pending;
  handlers.notificationclick({
    action: "reject",
    notification: { data: { type: "incoming_call", call_session_id: id, url: "./" }, close() {} },
    waitUntil(promise) { pending = promise; },
  });
  await pending;
  assert.equal(message.type, "malachite-call-notification-action");
  assert.equal(message.action, "reject");
  assert.equal(message.call_session_id, id);
  assert.equal(focused, 1);
  assert.equal(navigated, 0);
  assert.equal(opened, "");
});

test("call notification actions retain a deep-link fallback when no app window is open", async () => {
  const handlers = {};
  const id = "123e4567-e89b-42d3-a456-426614174000";
  let opened = "";
  const context = {
    URL,
    self: {
      registration: { scope: "https://famousnadroj-sys.github.io/malachite/" },
      addEventListener(name, handler) { handlers[name] = handler; },
      clients: { matchAll: async () => [], openWindow: async (url) => { opened = url; } },
    },
  };
  vm.runInNewContext(readFileSync(new URL("../sw.js", import.meta.url), "utf8"), context);
  let pending;
  handlers.notificationclick({
    action: "reject",
    notification: { data: { type: "incoming_call", call_session_id: id, url: "./" }, close() {} },
    waitUntil(promise) { pending = promise; },
  });
  await pending;
  const result = new URL(opened);
  assert.equal(result.searchParams.get("incoming_call"), id);
  assert.equal(result.searchParams.get("incoming_action"), "reject");
});

test("incoming calls expire and remote status changes stop the ringing screen", () => {
  const calls = readFileSync(new URL("../calls.js", import.meta.url), "utf8");
  assert.match(calls, /function dismissIncoming\(id\)/);
  assert.match(calls, /function expireIncoming\(id\)\{[\s\S]*?if\(callBusy\|\|callState\)\{incomingExpiryTimer=setTimeout\(function\(\)\{expireIncoming\(id\)\},1000\)/);
  assert.match(calls, /incomingExpiryTimer=setTimeout\(function\(\)\{expireIncoming\(row\.id\)\}/);
  assert.match(calls, /notificationBridge\.show=showIncomingCall/);
  assert.match(calls, /function bindNotificationMessages\(\)/);
  assert.match(calls, /malachite-call-notification-action/);
  assert.match(calls, /eq\('callee_id',uid\)\.eq\('status','pending'\)/);
  assert.ok(calls.includes("['accepted','ended','rejected','expired'].indexOf(row.status)>=0)dismissIncoming(row.id)"));
});

test("JaaS join and remote participant waits are bounded and cleared on teardown", () => {
  const calls = readFileSync(new URL("../calls.js", import.meta.url), "utf8");
  assert.ok(calls.includes("state.joinTimeout=setTimeout"));
  assert.ok(calls.includes("},45000)"));
  assert.ok(calls.includes("state.remoteJoinTimeout=setTimeout"));
  assert.ok(calls.includes("},60000)"));
  assert.ok(calls.includes("clearTimeout(s.joinTimeout)"));
  assert.ok(calls.includes("clearTimeout(s.remoteJoinTimeout)"));
});

test("JaaS token, SDK and media callbacks cannot continue after an account switch", () => {
  const calls = readFileSync(new URL("../calls.js", import.meta.url), "utf8");
  assert.match(calls, /async function joinJitsi\(state\)\{\n  var uid=me&&me\.id/);
  assert.match(calls, /await malCallBoundedRequest\(sb\.functions\.invoke\('malachite-jaas-token'[\s\S]*?if\(!me\|\|me\.id!==uid\|\|!callState\|\|callState\.id!==state\.id\)return/);
  assert.match(calls, /await loadJitsi\(jaasAppId\);if\(!me\|\|me\.id!==uid\|\|!callState\|\|callState\.id!==state\.id\)return/);
  assert.match(calls, /function isCurrentConference\(\)\{return !!me&&me\.id===uid/);
  assert.match(calls, /async function updateCallAudioStatus\(\)\{\n  var uid=me&&me\.id/);
  assert.match(calls, /function isCurrentCall\(\)\{return !!uid&&!!me&&me\.id===uid/);
});

test("call polling and audio diagnostics also verify session ownership", () => {
  const calls = readFileSync(new URL("../calls.js", import.meta.url), "utf8");
  assert.match(calls, /var uid=me&&me\.id;if\(!uid\|\|!callState\|\|\(callState\.caller_id!==uid&&callState\.callee_id!==uid\)\)return/);
  assert.match(calls, /var uid=me&&me\.id,api=jitsiApi,state=callState,callId=state&&state\.id/);
  assert.match(calls, /state\.caller_id===uid\|\|state\.callee_id===uid/);
  assert.match(calls, /callState===state&&jitsiApi===api/);
});
