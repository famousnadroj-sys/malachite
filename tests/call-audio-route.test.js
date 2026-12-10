'use strict';
const assert = require('node:assert/strict');
const runtime = require('../call-runtime.js');

const devices = [
  { deviceId: 'default', label: 'Default - Microphone' },
  { deviceId: 'earpiece-1', label: 'Headset earpiece' },
  { deviceId: 'speaker-1', label: 'Speakerphone' }
];

const routes = runtime.findAndroidAudioRouteDevices(devices);
assert.equal(routes.earpiece.deviceId, 'earpiece-1');
assert.equal(routes.speakerphone.deviceId, 'speaker-1');

assert.equal(runtime.findAndroidAudioRouteDevices([
  { deviceId: 'default', label: 'Default' },
  { deviceId: 'mic-1', label: 'Built-in microphone' }
]), null);

assert.equal(runtime.findAndroidAudioRouteDevices([
  { deviceId: 'same', label: 'Earpiece and speakerphone' },
  { deviceId: 'same', label: 'Speakerphone' }
]), null);

assert.equal(runtime.isExternalAudioAccessory({ label: 'Bluetooth headset' }), true);
assert.equal(runtime.isExternalAudioAccessory({ label: 'Headset earpiece' }), false);
assert.equal(runtime.isExternalAudioAccessory({ label: 'Built-in microphone' }), false);

console.log('call-audio-route detection tests passed');
