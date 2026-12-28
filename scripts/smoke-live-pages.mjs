import process from "node:process";
import { readFileSync } from "node:fs";

// Keep the calls.js cache key below aligned with index.html and scripts/validate.mjs.

const isPullRequest = process.env.GITHUB_EVENT_NAME === "pull_request" || process.env.MALACHITE_CANDIDATE_CHECK === "1";
const callCacheKey = "20261228-group-call-sdk-bridge-v1";
const publicCallCacheKey = callCacheKey;

// Production smoke checks also need the cache version from the checked-out release.
const workerSource = readFileSync("sw.js", "utf8");
const staticCacheMatch = workerSource.match(/const CACHE = "malachite-static-v([0-9]+)"/);
const staticCacheMarker = staticCacheMatch ? "malachite-static-v" + staticCacheMatch[1] : "";
if (!staticCacheMarker) throw new Error("The checked-out service worker is missing its versioned static cache marker.");

// Pull requests validate the exact candidate files checked out by Actions.
// The public Pages site is tested only after a main-branch deployment, so a
// PR cannot pass by observing an older production cache or script.
if (isPullRequest) {
  const html = readFileSync("index.html", "utf8");
  if (/<a\b[^>]*id=["']mal-match-home-cta["']/i.test(html) ||
      /<a\b[^>]*href=["'][^"']*\/preview\//i.test(html)) {
    throw new Error("PR candidate must not expose a public link to the Match staging preview.");
  }
  const worker = readFileSync("sw.js", "utf8");
  const staticCacheMatch = worker.match(/const CACHE = "malachite-static-v([0-9]+)"/);
  const staticCacheMarker = staticCacheMatch ? "malachite-static-v" + staticCacheMatch[1] : "";
  const calls = readFileSync("calls.js", "utf8");
  const callRuntime = readFileSync("call-runtime.js", "utf8");
  if (!html.includes("./calls.js?v=" + callCacheKey) || !html.includes("./call-runtime.js?v=20261210-call-runtime-v8")) {
    throw new Error("PR candidate index.html is not referencing the current website call media cache keys.");
  }
  if (!html.includes("./malachite-premium-profiles.js?v=20261218-profile-viewer-async-photos-v2") || !readFileSync("malachite-premium-profiles.js", "utf8").includes("img.onerror=function(){if(typeof malRefreshProfilePhoto==='function')malRefreshProfilePhoto(img,p.id,activeIndex)}") || !readFileSync("malachite-premium-profiles.js", "utf8").includes("function malMakeUnavailableProfile(id,profiles)")) {
    throw new Error("PR candidate premium profile viewer must recover expired signed photo URLs and use a versioned asset URL.");
  }
  const app = readFileSync("app-core.js", "utf8");
  const locationCatalog = readFileSync("malachite-locations.js", "utf8");
  const locationAsset = "./malachite-locations.js?v=20261228-drc-location-catalog-v2";
  if (!html.includes(locationAsset) || !worker.includes(locationAsset) ||
      !app.includes("malCollectLocation('su')") || !app.includes("Q.province_id") ||
      !app.includes("location_area_id") || !locationCatalog.includes("CD83-CITY-LUMUMBAVILLE")) {
    throw new Error("PR candidate must load the national province/area catalog and use it in signup, profile and discovery.");
  }
  if (!app.includes("var coverRecovery=avatarCover?") || !app.includes("malRefreshAvatar(this,this.dataset.profileId)") || !app.includes("malRefreshProfilePhoto(this,this.dataset.profileId,0)")) {
    throw new Error("PR candidate Découvrir cards must recover expired avatar and profile-photo URLs.");
  }
  const ux = readFileSync("malachite-user-experience.js", "utf8");
  if (!app.includes("var items=[['home','Découvrir'],['match','Match'],['search','Recherche'],['chat','Messages'],['calls','Appels'],['rdv','RDV'],['offres','Offres'],['me','Moi']]") || app.includes("['payment','Paiement']")) {
    throw new Error("PR candidate must expose eight compact member tabs and remove the duplicate Payment tab.");
  }
  if (!html.includes("malachite-fixed-bottom-navigation-v1") || !html.includes("overflow-x:hidden!important")) {
    throw new Error("PR candidate must render all member tabs in one non-scrollable bottom navigation row.");
  }
  if (!ux.includes("mal-user-menu-icon svg") || !ux.includes("mal-call-icon") || !ux.includes("--mal-text-scale")) {
    throw new Error("PR candidate must use refined vector icons and apply display preferences throughout conversations.");
  }
  if (!app.includes("if(sig!==lastSig)lastSig=sig;") ||
      !app.includes("if(tab==='chat')draw(true);") ||
      !app.includes("draw(true);")) {
    throw new Error("Chat list must render loading and successful refresh states.");
  }
  if (!app.includes("Chargement des blocages") ||
      !app.includes("Signature des photos de profil") ||
      !app.includes("Signature des photos de découverte")) {
    throw new Error("Discovery and profile photo requests must have independent hard timeouts.");
  }
  if (!app.includes("function malBoundedRequest(query,timeoutMs,label)") ||
      !app.includes("Chargement des rendez-vous") ||
      !app.includes("Chargement des paiements")) {
    throw new Error("PR candidate app-core must bound slow appointment, Match and administration requests.");
  }
  if (!html.includes("./app-core.js?v=20261228-social-bridge-v32") || !html.includes("./malachite-business.js?v=20261228-business-preparation-polish-v36") || !html.includes("./malachite-business.css?v=20261228-signup-choice-polish-v13") ||
      !app.includes("async function malReadSessionWithRetry()") ||
      !app.includes("Promise.race([sessionPromise,timeoutPromise])") ||
      !app.includes("window.location.reload()") ||
      !app.includes("function malRetrySession()")) {
    throw new Error("PR candidate HTML and app-core must include bounded auth-session recovery.");
  }
  if (!app.includes("function malSafeProfilePart(label,renderer)") || !app.includes("typeof x==='string'&&x.indexOf('🗣')<0") || !app.includes("typeof p==='object'&&!Array.isArray(p)&&p.id") || !app.includes("Date indisponible")) {
    throw new Error("Moi profile rendering must isolate optional sections and ignore malformed profile, blocked-member and feedback values.");
  }
  if (!app.includes('function malLoadDiscoveryExtras(uid)') || !app.includes('async function loadMyAvis()') || !app.includes("tab==='me')return") ||
      !app.includes("var existing=Array.from(nav.querySelectorAll('button[data-k]'))") ||
      !app.includes("if(!same){") ||
      !html.includes('id="malachite-navigation-quiet-v3"') ||
      !html.includes("nav#nav,nav#nav *{animation:none!important;transition:none!important;transform:none!important") ||
      !app.includes("window.addEventListener('click',malActivateNavigation,true)") ||
      !app.includes("node.matches('nav#nav button[data-k]')") ||
      !app.includes("window.__malStableNavigationBound") ||
      app.includes("document.addEventListener('touchend',malActivateNavigation") ||
      app.includes("document.addEventListener('pointerup',malActivateNavigation") ||
      !app.includes("malBindStableNavigation();") ||
      app.includes("function malBindNavigationButton(button)") ||
      !app.includes("function malHasAdminHint(uid)") ||
      !app.includes("malSetAdminHint(uid,allowed);") ||
      app.includes('onclick="goTab(') || app.includes('malFounderLandingDone') ||
      !app.includes("sessionStorage.getItem('malachite:fast-home:v2')") ||
      !app.includes("localStorage.setItem(MAL_VIEW_STATE_KEY") ||
      !app.includes("localStorage.getItem(MAL_VIEW_STATE_KEY") ||
      !app.includes("window.addEventListener('pagehide',persistMalView)")) {
    throw new Error("PR candidate navigation must use one persistent delegated listener and preserve restored-tab behavior.");
  }
  if (!html.includes("malachite-user-experience.js?v=20261228-notification-choice-v7") ||
      !ux.includes("display:flex!important;align-items:center!important;justify-content:space-between!important") ||
      ux.includes("padding-right:112px!important") ||
      !html.includes("malachite-navigation-polish-v176") || !html.includes("nav#nav button.on::before")) {
    throw new Error("PR candidate is missing responsive mobile header and visible active-tab styling.");
  }
  if (!worker.includes('const cached = await cache.match("./")') ||
      !worker.includes('const isAppHome = url.pathname === scopePath || url.pathname === scopePath + "index.html";') ||
      !worker.includes('const cached = await cache.match(request)') ||
      !worker.includes('if (!isAppHome)') ||
      !worker.includes('if (cached) return cached;')) {
    throw new Error("PR candidate service worker must serve the verified release shell and static assets from cache immediately.");
  }
  if (!worker.includes(staticCacheMarker) || !worker.includes("./calls.js?v=" + callCacheKey)) {
    throw new Error("PR candidate service worker is not aligned to the website call assets and current static cache.");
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
  if (!calls.includes("resolution:480,p2p:{enabled:false}") || !calls.includes("callMicManuallyChanged=false;callBusy=true;preloadJitsiSdk();") || !calls.includes("callMicManuallyChanged=false;callBusy=true;callState={id:row.id") || !calls.includes("ensureMediaUnmuted") || !calls.includes("callDiag('microphone-auto-unmute-result'")) throw new Error("PR candidate is missing guarded microphone auto-unmute or direct Videobridge startup.");
  console.log(`MALACHITE PR CANDIDATE CHECK PASSED: national location asset v13, calls v199, call-runtime v8 and static cache ${staticCacheMarker} are aligned; authenticated provider gate retained.`);
  process.exit(0);
}

const siteUrl = process.env.SITE_URL || "https://famousnadroj-sys.github.io/malachite/";
const base = new URL(siteUrl);
if (base.protocol !== "https:") throw new Error("The public MALACHITE site must use HTTPS.");
if (!base.pathname.endsWith("/")) base.pathname += "/";

async function get(path, expected, cacheBust = false) {
  const url = new URL(path, base);
  let lastError;
  for (let attempt = 1; attempt <= 12; attempt++) {
    try {
      const requestUrl = new URL(url.href);
      if (cacheBust) requestUrl.searchParams.set("malachite_smoke", Date.now() + "-" + attempt);
      const response = await fetch(requestUrl, { cache: "no-store", signal: AbortSignal.timeout(15000) });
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

const appCoreAsset = "app-core.js?v=20261228-social-bridge-v30";
const premiumProfilesAsset = "malachite-premium-profiles.js?v=20261218-profile-viewer-async-photos-v2";
const financeAsset = "malachite-founder-finance.js?v=20261222-push-prompt-v2";
const html = await get("", "./" + appCoreAsset, true);
if (!html.includes("./malachite-refinement.css?v=20261228-dating-discovery-feed-v39")) throw new Error("Live homepage is not referencing the active refinement stylesheet.");
await get("malachite-refinement.css?v=20261228-dating-discovery-feed-v39", "MALACHITE v24 — complete product-surface refinement");
if (!html.includes("./" + premiumProfilesAsset)) throw new Error("Live homepage is not referencing the current premium profile viewer asset.");
const premiumProfiles = await get(premiumProfilesAsset, "img.onerror=function(){if(typeof malRefreshProfilePhoto==='function')malRefreshProfilePhoto(img,p.id,activeIndex)}");
if (!premiumProfiles.includes("function malMakeUnavailableProfile(id,profiles)") || !premiumProfiles.includes("p=malMakeUnavailableProfile(id,profs)")) {
  throw new Error("Live premium profile viewer must purge stale profiles when current access is denied.");
}

if (!html.includes('<a href="./decouvrir.html">À propos de MALACHITE · Présentation et phase pilote</a>')) {
  throw new Error("The live footer must link to the dedicated public presentation page.");
}
await get(financeAsset, "installFinanceDashboard");
const presentationHtml = await get("decouvrir.html", "Découvrir MALACHITE", true);
if (!presentationHtml.includes('rel="canonical"') || !presentationHtml.includes('href="https://famousnadroj-sys.github.io/malachite/decouvrir.html"')) {
  throw new Error("The public presentation page must be directly reachable at its own URL.");
}
for (const url of [
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js",
  "https://unpkg.com/@supabase/supabase-js@2.120.1/dist/umd/supabase.js",
]) {
  if (!html.includes(url)) throw new Error("Live page is not using the valid Supabase UMD asset path: " + url);
}
if (html.includes("supabase.min.js")) throw new Error("Live page still references the nonexistent Supabase minified UMD path.");
if (/<a\b[^>]*id=["']mal-match-home-cta["']/i.test(html) ||
    /<a\b[^>]*href=["'][^"']*\/preview\//i.test(html)) {
  throw new Error("The public homepage must not link to the Match staging preview.");
}
if (!/<title>Malachite/i.test(html)) throw new Error("Unexpected public page title.");
if (html.includes("MALACHITE · ENVIRONNEMENT DE TEST") || html.includes("sbawknyxcjslvhknomkd")) {
  throw new Error("Staging marker or staging project reference leaked into the public HTML.");
}

if (!html.includes("./" + appCoreAsset)) throw new Error("Public homepage is not referencing the current versioned app-core asset.");
const app = await get(appCoreAsset, "https://tscsmemsvgacqioncash.supabase.co");
if (!app.includes("async function malReadSessionWithRetry()") || !app.includes("function malRetrySession()")) {
  throw new Error("Live app core is missing the v170 auth-session retry and explicit recovery action.");
}
if (!app.includes("profileListStatus") || !app.includes("membres visibles") || !app.includes("profileCards")) throw new Error("Live app core is missing the discovery count loading/error state fix.");
if (!app.includes("var coverRecovery=avatarCover?") || !app.includes("malRefreshAvatar(this,this.dataset.profileId)") || !app.includes("malRefreshProfilePhoto(this,this.dataset.profileId,0)")) throw new Error("Live Découvrir cards must recover expired avatar and profile-photo URLs.");
const stagingProjectRef = "sbawknyxcjslvhknomkd";
const stagingPublishableKey = "sb_publishable_rXT4ztk4NLX-PeK2spwzqg_UcKMnRD5";
const previewHostGuard = "var malCallPreviewHost=(window.location.hostname==='famousnadroj-sys.github.io'&&window.location.pathname.startsWith('/malachite/match-preview/'))||(window.location.hostname==='malachite-call-preview.vercel.app'||(window.location.hostname.startsWith('malachite-call-preview-')&&window.location.hostname.endsWith('.vercel.app')));";
const isolatedPreviewConfig = [
  "var malSupabaseUrl=malCallPreviewHost?'https://sbawknyxcjslvhknomkd.supabase.co':'https://tscsmemsvgacqioncash.supabase.co';",
  "var malSupabaseAnonKey=malCallPreviewHost?'sb_publishable_rXT4ztk4NLX-PeK2spwzqg_UcKMnRD5':'sb_publishable_XDpqSzsPNeVduv6aGyjuoA_suakeFN0';",
  "supabase.createClient(malSupabaseUrl,malSupabaseAnonKey,"
];
if (app.includes(stagingProjectRef) || app.includes(stagingPublishableKey)) {
  if (!app.includes(previewHostGuard) || !isolatedPreviewConfig.every((part) => app.includes(part)) ||
      app.split(stagingProjectRef).length !== 2 || app.split(stagingPublishableKey).length !== 2) {
    throw new Error("Staging Supabase configuration is not exclusively isolated behind the dedicated preview hostname.");
  }
}
if (!app.includes("https://tscsmemsvgacqioncash.supabase.co") ||
    !app.includes("sb_publishable_XDpqSzsPNeVduv6aGyjuoA_suakeFN0")) {
  throw new Error("Production Supabase configuration is missing from the public application.");
}
if (!isPullRequest && (!app.includes("function malFailStartup(message)") || !app.includes("window.malShowStartupRecovery(malStartupMessage,true);") || !readFileSync("index.html", "utf8").includes("function showRecovery(message,force)"))) throw new Error("Live startup must force the recovery screen and clear progress when session verification stalls.");
if (!isPullRequest && (!app.includes("malUpdateProgressComplete") || !app.includes("function malUpdateProgressUI(") || !app.includes("var malUpdateState=null;") || app.includes("MAL_UPDATE_PROGRESS_KEY") || !app.includes("MAL_UPDATE_PROGRESS") || !app.includes("MAL_UPDATE_FAILED"))) throw new Error("Live app core is missing isolated service-worker update progress.");
 if (!isPullRequest && (!app.includes("window.requestAnimationFrame(function(){window.setTimeout(function(){try{draw(true)}") || /malUpdateProgress(?:Step|Complete)\((?:45|58|68|76)|malUpdateProgressComplete\('Session vérifiée/.test(app))) throw new Error("Live session restoration must remain independent from service-worker update progress.");

if (!isPullRequest && (!app.includes("window.addEventListener('click',malActivateNavigation,true)") ||
    !app.includes("node.matches('nav#nav button[data-k]')") ||
    !app.includes("window.__malStableNavigationBound") ||
    app.includes("document.addEventListener('touchend',malActivateNavigation") ||
    app.includes("document.addEventListener('pointerup',malActivateNavigation") ||
    !app.includes("malBindStableNavigation();") ||
    app.includes("function malBindNavigationButton(button)") ||
    !app.includes("function malHasAdminHint(uid)") ||
    app.includes('onclick="goTab(') || app.includes('malFounderLandingDone') ||
    !app.includes("sessionStorage.getItem('malachite:fast-home:v2')"))) {
  throw new Error("Live app core is missing persistent delegated mobile navigation or still forces Admin on refresh.");
}
if (!isPullRequest && (!html.includes("./app-core.js?v=20261228-social-bridge-v30") || !html.includes("./malachite-business.js?v=20261228-business-preparation-polish-v36"))) {
  throw new Error("Public homepage is not referencing the current auth-session recovery asset.");
}
if (!isPullRequest && !html.includes("./calls.js?v=" + callCacheKey)) {
  throw new Error("Public homepage is not referencing the current stable call/media cache key.");
}
const worker = await get("sw.js", staticCacheMarker);
if (!worker.includes('const INSTALL_SHELL = ["./", "./decouvrir.html"') ||
    !worker.includes('const presentationPath = new URL("./decouvrir.html", self.registration.scope).pathname;') ||
    !worker.includes('if (url.pathname === presentationPath)') ||
    !worker.includes('const cached = await cache.match(presentationUrl);')) {
  throw new Error("The live presentation page must be pre-cached and served by the dedicated service-worker route.");
}
if (!isPullRequest && (!worker.includes("client.postMessage({") || !worker.includes("malachite-call-notification-action"))) throw new Error("Live service worker is not preserving active call pages for notification actions.");
if (!isPullRequest) {
  const ux = await get("malachite-user-experience.js?v=20261228-notification-choice-v7", "display:flex!important;align-items:center!important;justify-content:space-between!important");
  if (!ux.includes("action: 'checkForUpdates'") || !ux.includes("window.MalachiteAudio.postMessage") || !ux.includes("malCheckForServiceWorkerUpdate")) {
    throw new Error("Live manual refresh must invoke the native Android update checker when available.");
  }
  if (ux.includes("padding-right:112px!important") || ux.includes("right:62px!important")) {
    throw new Error("Public mobile header still uses overlapping absolute-position controls.");
  }
}
const calls = await get("calls.js?v=" + publicCallCacheKey, "performance.now()");
if (!isPullRequest && (!calls.includes("function expireIncoming(id)") ||
    !calls.includes("function bindNotificationMessages()") ||
    !calls.includes("state.joinTimeout=setTimeout") ||
    !calls.includes("state.remoteJoinTimeout=setTimeout"))) {
  throw new Error("Live call client is missing bounded JaaS connection and incoming-call lifecycle handling.");
}

if (!isPullRequest && (!calls.includes("function expireIncoming(id)") ||
    !calls.includes("function bindNotificationMessages()") ||
    !calls.includes("notificationBridge.show=showIncomingCall") ||
    !calls.includes("JAAS_PUBLIC_APP_ID=result.data.app_id"))) {
  throw new Error("Live call client is missing the authenticated notification bridge or stale-invitation cleanup.");
}

if (!calls.includes("setAudioOutputDevice") || !calls.includes("window.malToggleSpeaker=async function()") ||
    calls.includes("malNativeAudio(") || calls.includes("setAudioInputDevice(")) {
  throw new Error("Live call client must use browser-supported output selection only and must not depend on native audio bridges or microphone-input routing.");
}
if (calls.includes("localStorage.getItem('mal_photo_cache:'") ||
    calls.includes("localStorage.setItem('mal_photo_cache:'")) {
  throw new Error("Live call client still persists expiring signed photo URLs.");
}
if (!calls.includes("callFrame.setAttribute('allow'") || !calls.includes("updateCallAudioStatus") || (!isPullRequest && (!calls.includes("startWithAudioMuted:false,startWithVideoMuted:true") || !calls.includes("prejoinConfig:{enabled:false,showAudioTest:false,showHangUp:false}") || !calls.includes("watchAcceptedCall(callState);await joinJitsi(callState)") || !calls.includes("startCallStatusPolling")))) {
  throw new Error("Live call client is missing JaaS media permissions or audio diagnostics.");
}
const chatUi = await get("malachite-chat-ui.js?v=20261219-chat-ui-runtime-fix-v2", "Disponibles après un match réciproque.");
if (chatUi.includes('IC.centre=')) throw new Error("Deployed chat UI still contains the undefined IC assignment.");
if (!chatUi.includes("malOriginalChatMatchBox") || !chatUi.includes("Appel audio") || !chatUi.includes("Appel vidéo")) {
  throw new Error("Live chat is missing the audio/video call entry points.");
}
await get("manifest.webmanifest", '"display"');
await get("icons/malachite.svg", "<svg");
await get("robots.txt", "Sitemap:");
await get("sitemap.xml", "<urlset");
const previewBase = "https://famousnadroj-sys.github.io/malachite/match-preview/";
const previewHtml = await get(previewBase, "MALACHITE · ENVIRONNEMENT DE TEST", true);
if (!previewHtml.includes('<meta name="robots" content="noindex,nofollow">')) {
  throw new Error("Dedicated Match preview must remain excluded from search indexing.");
}
const previewCore = await get(new URL("app-core.js", previewBase).href, "sbawknyxcjslvhknomkd.supabase.co");
if (!previewCore.includes("function matchExperience") ||
    !previewCore.includes("https://" + stagingProjectRef + ".supabase.co") ||
    !previewCore.includes(stagingPublishableKey) ||
    previewCore.includes("tscsmemsvgacqioncash") ||
    previewCore.includes("sb_publishable_XDpqSzsPNeVduv6aGyjuoA_suakeFN0")) {
  throw new Error("The isolated Match preview must contain only its staging Supabase project and publishable key.");
}
await get(new URL("sw.js", previewBase).href, "self.addEventListener(\"install\"");
await get(new URL("manifest.webmanifest", previewBase).href, '"display"');
await get(new URL("icons/malachite.svg", previewBase).href, "<svg");

console.log("MALACHITE LIVE PAGES CHECK PASSED: published homepage, production backend reference, photo-cache client, service-worker cache marker, call media permissions, manifest, icon and SEO files verified over HTTPS.");
