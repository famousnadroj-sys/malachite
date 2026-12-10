import process from "node:process";
import { readFileSync } from "node:fs";

// Keep the calls.js cache key below aligned with index.html and scripts/validate.mjs.

const isPullRequest = process.env.GITHUB_EVENT_NAME === "pull_request";
const callCacheKey = "20261210-call-audio-startup-v5";
const publicCallCacheKey = callCacheKey;
const staticCacheMarker = "malachite-static-v148";

// Pull requests validate the exact candidate files checked out by Actions.
// The public Pages site is tested only after a main-branch deployment, so a
// PR cannot pass by observing an older production cache or script.
if (isPullRequest) {
  const html = readFileSync("index.html", "utf8");
  const worker = readFileSync("sw.js", "utf8");
  const calls = readFileSync("calls.js", "utf8");
  const callRuntime = readFileSync("call-runtime.js", "utf8");
  if (!html.includes("./calls.js?v=" + callCacheKey) || !html.includes("./call-runtime.js?v=20261210-call-runtime-v6")) {
    throw new Error("PR candidate index.html is not referencing the current website call media cache keys.");
  }
  if (!worker.includes(staticCacheMarker) || !worker.includes("./calls.js?v=" + callCacheKey)) {
    throw new Error("PR candidate service worker is not aligned to the website call assets and cache v148.");
  }
  if (!calls.includes("sb.functions.invoke('malachite-jaas-token',{body:{action:'status'}})") ||
      !calls.includes("result.data.enabled!==true||result.data.configured!==true")) {
    throw new Error("PR candidate does not preserve the authenticated JaaS status/configuration gate.");
  }
  if (!callRuntime.includes("waitForMediaMuteState") || !callRuntime.includes("ensureMediaUnmuted") || !callRuntime.includes("jaasApiScriptUrl") || !calls.includes("loadJitsi(jaasAppId)") || !calls.includes("callFrame.setAttribute('allow'") ||
      !calls.includes("updateCallAudioStatus") ||
      !calls.includes('function preloadJitsiSdk()') || !calls.includes('startRingtone();preloadJitsiSdk();') || !calls.includes('callBusy=true;preloadJitsiSdk();') ||
      !calls.includes("disableInitialGUM:false,startAudioOnly:state.mode==='audio',startWithAudioMuted:false,startWithVideoMuted:true") ||
      !calls.includes("prejoinConfig:{enabled:false,showAudioTest:false,showHangUp:false}")) {
    throw new Error("PR candidate is missing JaaS media permissions or audio diagnostics.");
  }
  if (!calls.includes("resolution:480,p2p:{enabled:false}") || !calls.includes("callMicManuallyChanged=false;callBusy=true;preloadJitsiSdk();") || !calls.includes("callMicManuallyChanged=false;callBusy=true;callState={id:row.id") || !calls.includes("callDiag('microphone-auto-unmute'")) || !calls.includes("ensureMediaUnmuted") || !calls.includes("callDiag('microphone-auto-unmute-result'") throw new Error("PR candidate is missing the per-call microphone reset or direct Videobridge startup.");
  console.log("MALACHITE PR CANDIDATE CHECK PASSED: index.html, calls.js, call-runtime.js and sw.js are aligned to call-audio-startup-v5/runtime-v6/cache-v148; authenticated provider gate retained.");
  process.exit(0);
}

const siteUrl = process.env.SITE_URL || "https://famousnadroj-sys.github.io/malachite/";
const base = new URL(siteUrl);
if (base.protocol !== "https:") throw new Error("The public MALACHITE site must use HTTPS.");
if (!base.pathname.endsWith("/")) base.pathname += "/";

async function get(path, expected) {
  const url = new URL(path, base);
  let lastError;
  for (let attempt = 1; attempt <= 12; attempt++) {
    try {
      const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15000) });
      const body = await response.text();
      if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
      if (expected && !body.includes(expected)) throw new Error(`Expected live marker missing at ${url}: ${expected}`);
      console.log(`OK ${response.status} ${url.pathname}`);
      return body;
    } catch (error) {
      lastError = error;
      if (attempt < 12) await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }
  throw lastError;
}

const html = await get("", "Match · aperçu");
if (!/<title>Malachite/i.test(html)) throw new Error("Unexpected public page title.");
if (html.includes("MALACHITE · ENVIRONNEMENT DE TEST") || html.includes("sbawknyxcjslvhknomkd")) {
  throw new Error("Staging marker or staging project reference leaked into the public page.");
}

const app = await get("app-core.js", "https://tscsmemsvgacqioncash.supabase.co");
if (app.includes("sbawknyxcjslvhknomkd")) throw new Error("Staging Supabase reference leaked into production JavaScript.");
if (!isPullRequest && (!app.includes("malUpdateProgressComplete") || !app.includes("function malUpdateProgressUI("))) throw new Error("Live app core is missing the persistent refresh progress indicator.");

if (!isPullRequest && !html.includes("./calls.js?v=" + callCacheKey)) {
  throw new Error("Public homepage is not referencing the current stable call/media cache key.");
}
await get("sw.js", staticCacheMarker);
const calls = await get("calls.js?v=" + publicCallCacheKey, "performance.now()");
if (!calls.includes("function malNativeAudio(action,value)") || !calls.includes("malNativeAudio('beginCallAudio')") || !calls.includes("malNativeAudio('getCurrentAudioRoute')") || !calls.includes("malNativeAudio('selectAudioRoute',route)") || !calls.includes("malNativeAudio('endCallAudio')")) {
  throw new Error("Live call client is missing the website-exposed audio routing capability checks.");
}
if (calls.includes("localStorage.getItem('mal_photo_cache:'") ||
    calls.includes("localStorage.setItem('mal_photo_cache:'")) {
  throw new Error("Live call client still persists expiring signed photo URLs.");
}
if (!calls.includes("callFrame.setAttribute('allow'") || !calls.includes("updateCallAudioStatus") || (!isPullRequest && (!calls.includes("startWithAudioMuted:false,startWithVideoMuted:true") || !calls.includes("prejoinConfig:{enabled:false,showAudioTest:false,showHangUp:false}") || !calls.includes("watchAcceptedCall(callState);await joinJitsi(callState)") || !calls.includes("startCallStatusPolling")))) {
  throw new Error("Live call client is missing JaaS media permissions or audio diagnostics.");
}
const chatUi = await get("malachite-chat-ui.js?v=20261130-call-controls-v1", "Disponibles après un match réciproque.");
if (!chatUi.includes("malOriginalChatMatchBox") || !chatUi.includes("Appel audio") || !chatUi.includes("Appel vidéo")) {
  throw new Error("Live chat is missing the audio/video call entry points.");
}
await get("manifest.webmanifest", '"display"');
await get("icons/malachite.svg", "<svg");
await get("robots.txt", "Sitemap:");
await get("sitemap.xml", "<urlset");

console.log("MALACHITE LIVE PAGES CHECK PASSED: published homepage, production backend reference, photo-cache client, service-worker cache marker, call media permissions, manifest, icon and SEO files verified over HTTPS.");
