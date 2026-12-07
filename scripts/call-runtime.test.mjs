import test from "node:test";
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
