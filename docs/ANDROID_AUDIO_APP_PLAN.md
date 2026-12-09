# Malachite Android companion — first milestone

## Goal
Keep the current GitHub Pages web app unchanged while adding an Android companion that loads the same authenticated Malachite web experience and exposes Android communication-audio routing to it.

## First milestone in this branch
- Minimal Android WebView shell pointed at the existing public site.
- Runtime delegation of microphone/camera permissions requested by the web app.
- JavaScript bridge exposing available communication routes and route selection.
- Android AudioManager routing for earpiece, speaker, wired headset and Bluetooth where the OS exposes the device.
- GitHub Actions debug APK build artifact.

## Important limitations
- This is an integration shell, not a production release.
- Android 12+ uses the communication-device APIs; older Android versions use legacy routing APIs with reduced guarantees.
- The OS and device manufacturer decide which routes are available. Bluetooth/AirPods appear as Bluetooth communication devices when paired and connected.
- A WebView bridge does not guarantee that every WebRTC/JaaS audio path obeys every OEM routing policy. Physical tests on multiple Android versions and Bluetooth devices are mandatory.
- No production website, Supabase schema, secrets, or release gates are changed by this milestone.

## Follow-up before public distribution
1. Wire window.MalachiteAudio into the existing call UI, preserving the browser fallback.
2. Add a privacy policy, app icon, package signing and release configuration.
3. Test login/session persistence, incoming/outgoing calls, microphone, earpiece, speaker, wired headsets, Bluetooth headsets and AirPods.
4. Verify lifecycle, incoming-call notifications, background/lock-screen behavior and WebRTC reconnects.
5. Review WebView security and navigation allowlists before production signing.
6. Build a signed release only after the tests pass.
