import process from "node:process";

// Keep the calls.js cache key below aligned with index.html and scripts/validate.mjs.

const isPullRequest = process.env.GITHUB_EVENT_NAME === "pull_request";
const callCacheKey = "20261203-call-media-v5";
const publicCallCacheKey = callCacheKey;
// This smoke test probes the published Pages site, not the PR preview. The last verified production Pages publish uses v134.
const staticCacheMarker = "malachite-static-v134";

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
if (calls.includes("localStorage.getItem('mal_photo_cache:'") ||
    calls.includes("localStorage.setItem('mal_photo_cache:'")) {
  throw new Error("Live call client still persists expiring signed photo URLs.");
}
if (!calls.includes("callFrame.setAttribute('allow'") || !calls.includes("updateCallAudioStatus") || (!isPullRequest && (!calls.includes("prejoinConfig:{enabled:false,showAudioTest:false,showHangUp:false}") || !calls.includes("watchAcceptedCall(callState);await joinJitsi(callState)") || !calls.includes("startCallStatusPolling")))) {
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
