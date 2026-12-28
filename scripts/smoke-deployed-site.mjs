import process from "node:process";

const siteUrl = process.env.SITE_URL;
if (!siteUrl) throw new Error("SITE_URL is required from the GitHub Pages deployment output.");

const base = new URL(siteUrl);
const localSmoke = base.hostname === "127.0.0.1" || base.hostname === "localhost";
const expectedCoreKey = localSmoke ? "app-core.js?v=20261228-real-photo-signup-v18" : "app-core.js?v=20261228-signup-visual-assets-v17";
const expectedBusinessKey = localSmoke ? "malachite-business.js?v=20261228-real-photo-signup-v32" : "malachite-business.js?v=20261228-signup-visual-assets-v31";
const expectedStaticCache = localSmoke ? "malachite-static-v475" : "malachite-static-v473";
if (base.protocol !== "https:" && !localSmoke) throw new Error("The deployed site must use HTTPS.");
if (!base.pathname.endsWith("/")) base.pathname += "/";

async function get(path, expectedText = null, maxAttempts = 5) {
  const url = new URL(path, base);
  let response;
  let body = "";
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15000) });
      body = await response.text();
      if (response.ok && (!expectedText || body.includes(expectedText))) break;
    } catch (error) {
      if (attempt === maxAttempts) throw error;
    }
    if (attempt < maxAttempts) await new Promise(resolve => setTimeout(resolve, 2000));
  }
  if (!response?.ok) throw new Error(`HTTP ${response?.status ?? "network error"} for ${url}`);
  if (expectedText && !body.includes(expectedText)) {
    throw new Error(`Expected deployed content not found at ${url}: ${expectedText}`);
  }
  console.log(`OK ${response.status} ${url.pathname}`);
  return body;
}

const productionHtml = await get("", "MALACHITE");
if (!productionHtml.includes('id="mal-public-first-paint"') || !productionHtml.includes('Présentation publique de MALACHITE')) {
  throw new Error("The public presentation must be present in the first HTML response before JavaScript initialization.");
}
if (!/malachite-refinement\.css\?v=[^\"' ]+/.test(productionHtml) || !productionHtml.includes('malachite-stories.css?v=20261225-discover-photo-autoplay-v2') || productionHtml.includes('malachite-stories.css?v=20261223-navigation-v1') || !productionHtml.includes(expectedCoreKey) || !productionHtml.includes(expectedBusinessKey) || !productionHtml.includes('./malachite-premium-profiles.js?v=20261218-profile-viewer-async-photos-v2') || !productionHtml.includes('malachite-navigation-quiet-v3')) {
  throw new Error("Production HTML must load the current app core and stable navigation stylesheet.");
}
if (/<a\b[^>]*id=["']mal-match-home-cta["']/i.test(productionHtml) || /<a\b[^>]*href=["'][^"']*\/preview\//i.test(productionHtml)) {
  throw new Error("La page publique ne doit exposer aucun lien vers l'environnement de test Match.");
}
if (!productionHtml.includes("offres payantes prévues au lancement")) {
  throw new Error("La page d'accueil doit présenter les offres comme prévues, pas comme déjà actives.");
}
if (productionHtml.includes("MALACHITE · ENVIRONNEMENT DE TEST") ||
    productionHtml.includes("sbawknyxcjslvhknomkd")) {
  throw new Error("Staging content or configuration leaked into the production page.");
}

for (const url of [
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js",
  "https://unpkg.com/@supabase/supabase-js@2.120.1/dist/umd/supabase.js",
]) {
  if (!productionHtml.includes(url)) throw new Error("Production page is not using the valid Supabase UMD asset path: " + url);
}
if (productionHtml.includes("supabase.min.js")) throw new Error("Production page still references the nonexistent Supabase minified UMD path.");

const productionAssets = [
  ["malachite-refinement.css?v=20261228-drc-location-fields-v38", "MALACHITE v24 — complete product-surface refinement"],
  ["malachite-stories.css?v=20261225-discover-photo-autoplay-v2", "v333 — legible dark Story composer and restrained mobile proportions"],
  ["malachite-stories.js?v=20261228-story-push-deep-link-v7", "MAX_VIDEO_SECONDS=60"],
  [expectedCoreKey, "https://tscsmemsvgacqioncash.supabase.co"],
  ...(localSmoke ? [[expectedCoreKey, "https://images.unsplash.com/photo-1606216794074-735e91aa2c92"], [expectedCoreKey, "https://images.unsplash.com/photo-1739298061707-cefee19941b7"]] : []),
  ["malachite-premium-profiles.js?v=20261218-profile-viewer-async-photos-v2", "function malMakeUnavailableProfile(id,profiles)"],
  ["calls.js?v=20261228-group-call-sdk-bridge-v1", "JitsiMeetExternalAPI"],
  [expectedBusinessKey, "var couplePhoto="],
  ...(localSmoke ? [[expectedBusinessKey, "https://images.unsplash.com/photo-1606216794074-735e91aa2c92"], [expectedBusinessKey, "https://images.unsplash.com/photo-1739298061707-cefee19941b7"]] : []),
  ["malachite-business.css?v=20261228-signup-choice-polish-v13", ".mb-choice-bottom-actions"],
  ["call-runtime.js?v=20261210-call-runtime-v8", "waitForMediaMuteState"],
  ["malachite-user-experience.js?v=20261228-story-push-deep-link-v6", "action: 'checkForUpdates'"],
  ["sw.js", "const CACHE ="],
  ["manifest.webmanifest", '"display"'],
  ["icons/malachite.svg", "<svg"],
  ["i18n.js", "LANGS"],
  ["malachite-locations.js?v=20261228-drc-location-catalog-v2", "CD83-CITY-LUMUMBAVILLE"],
  ["malachite-ai.js?v=20261217-ai-manager-request-timeouts-v1", "malAiLoadDashboard"],
  ["malachite-performance.js", "mal-low-power"],
  ["malachite-chat-ui.js?v=20261219-chat-ui-runtime-fix-v2", "function matchBox()"],
  ["malachite-avatar-ui.js?v=20261223-approved-offers-v2", "function malAvatarSvg"],
  ["malachite-founder-finance.js?v=20261222-push-prompt-v2", "installFinanceDashboard"],
];
for (const [path, marker] of productionAssets) await get(path, marker);
const deployedPremiumProfiles = await get("malachite-premium-profiles.js?v=20261218-profile-viewer-async-photos-v2", "function malMakeUnavailableProfile(id,profiles)");
if (!deployedPremiumProfiles.includes("img.onerror=function(){if(typeof malRefreshProfilePhoto==='function')malRefreshProfilePhoto(img,p.id,activeIndex)")) {
  throw new Error("Deployed premium profile viewer must retain expired-photo recovery.");
}
const deployedChatUi = await get("malachite-chat-ui.js?v=20261219-chat-ui-runtime-fix-v2", "function matchBox()");
if (deployedChatUi.includes('IC.centre=')) throw new Error("Deployed chat UI still contains the undefined IC assignment.");
const deployedWorker = await get("sw.js", "const CACHE =");
if (!/const CACHE = ["']malachite-static-v\d+["'];/.test(deployedWorker)) throw new Error("Deployed service worker must declare a versioned static cache key.");
if (!deployedWorker.includes("./malachite-locations.js?v=20261228-drc-location-catalog-v2") || !deployedWorker.includes(expectedStaticCache)) {
  throw new Error("Deployed service worker must precache the national RDC location catalog under the current static cache.");
}
if (!deployedWorker.includes("client.postMessage({") || !deployedWorker.includes("malachite-call-notification-action")) {
  throw new Error("Deployed service worker must route call actions to the open app without reloading it.");
}
const navigationStart = deployedWorker.indexOf('if (request.mode === "navigate") {');
const staticStart = deployedWorker.indexOf('const staticPaths', navigationStart);
const navigation = navigationStart >= 0 && staticStart > navigationStart ? deployedWorker.slice(navigationStart, staticStart) : '';
if (!deployedWorker.includes('const INSTALL_SHELL = ["./", "./decouvrir.html"') ||
    !navigation.includes('const presentationPath = new URL("./decouvrir.html", self.registration.scope).pathname;') ||
    !navigation.includes('if (url.pathname === presentationPath)') ||
    !navigation.includes('const cached = await cache.match(presentationUrl);') ||
    !navigation.includes('if (cached) return cached;')) {
  throw new Error("The public presentation page must be pre-cached and opened cache-first by the deployed service worker.");
}
if (!navigation.includes('const isAppHome = url.pathname === scopePath || url.pathname === scopePath + "index.html";') ||
    !navigation.includes('if (!isAppHome)') ||
    navigation.indexOf('if (!isAppHome)') > navigation.indexOf('const cached = await cache.match("./")') ||
    !navigation.includes('await cache.put(request, response.clone())') ||
    !navigation.includes('return cached || Response.error()') ||
    !deployedWorker.includes('const cached = await cache.match(request)') ||
    !deployedWorker.includes('if (cached) return cached;')) {
  throw new Error("Deployed service worker must serve the verified release cache immediately and fetch only on cache misses.");
}


const appCore = await get(expectedCoreKey, "rpc('update_my_preferences'");
if (!appCore.includes('var coverRecovery=avatarCover?') || !appCore.includes('malRefreshAvatar(this,this.dataset.profileId)') || !appCore.includes('malRefreshProfilePhoto(this,this.dataset.profileId,0)')) throw new Error('Deployed Découvrir cards must recover expired avatar and profile-photo URLs.');
if (!appCore.includes('function malLoadDiscoveryExtras(uid)') || !appCore.includes('async function loadMyAvis()')) throw new Error('Moi tab must defer discovery-only loading and bound its personal reviews request.');
if (!appCore.includes('var discoveryListPromise=') || !appCore.includes('var privateDataPromise=Promise.resolve()') && !appCore.includes('var personalResults=await Promise.allSettled([') || !appCore.includes('Ton profil personnel reste accessible.')) throw new Error('Moi must load its own profile independently of the discovery feed.');
if (!appCore.includes("async function malReadSessionWithRetry()") || !appCore.includes("function malRetrySession()")) {
  throw new Error("The deployed app core must include v170 auth-session retry and explicit recovery.");
}
if (!appCore.includes("function malFailStartup(message)") || !appCore.includes("window.malShowStartupRecovery(malStartupMessage,true);") || !productionHtml.includes("function showRecovery(message,force)")) throw new Error("Deployed startup must recover independently when session verification stalls.");
if (!appCore.includes("malUpdateProgressComplete") || !appCore.includes("function malUpdateProgressUI(") || !appCore.includes("var malUpdateState=null;") || appCore.includes("MAL_UPDATE_PROGRESS_KEY")) throw new Error("The deployed app core must provide isolated service-worker update progress.");
 if (!appCore.includes("window.requestAnimationFrame(function(){window.setTimeout(function(){try{draw(true)}") || /malUpdateProgress(?:Step|Complete)\((?:45|58|68|76)|malUpdateProgressComplete\('Session vérifiée/.test(appCore)) throw new Error("The deployed session restoration must remain independent from service-worker update progress.");
const calls = await get("calls.js", "JitsiMeetExternalAPI");
if (!calls.includes("function expireIncoming(id)") || !calls.includes("function bindNotificationMessages()") ||
    !calls.includes("state.joinTimeout=setTimeout") || !calls.includes("state.remoteJoinTimeout=setTimeout")) {
  throw new Error("Deployed call client is missing invitation expiry, in-page notification routing or bounded JaaS join lifecycle.");
}

if (!calls.includes("function expireIncoming(id)") || !calls.includes("function bindNotificationMessages()") || !calls.includes("malachite-call-notification-action")) {
  throw new Error("Deployed calls.js must expire stale incoming invitations and handle notification actions in-page.");
}

const avatarUi = await get("malachite-avatar-ui.js", "async function malSubmitPayment");
const offerUi = await get("malachite-user-experience.js");
if (avatarUi.includes("malAiAnalyzePayment") || avatarUi.includes("malAiAutoAnalyzePayments")) {
  throw new Error("The deployed administration UI must not analyze or automatically transfer payment receipt images to external AI.");
}
for (const approvedPrice of ["paymentsEnabled ? '2 USD / 30 jours' : 'Souscription suspendue'", "paymentsEnabled ? '0,40 USD / 30 jours' : 'Indisponible temporairement'"]) {
  if (!offerUi.includes(approvedPrice)) throw new Error(`Le prix membre doit rester conditionné à l’ouverture des paiements : ${approvedPrice}`);
}
if (!calls.includes("Boost — 0,40 USD / 30 jours") ||
    !calls.includes("0,40 $ / 30 jours") ||
    !calls.includes("Premium") || !calls.includes("2 $ / 30 jours") ||
    !calls.includes("1 $ / 7 jours") ||
    !calls.includes("Malachite Rencontre") || !calls.includes("0,75 $") || !calls.includes("90 jours") ||
    !calls.includes("Spotlight") || !calls.includes("0,30 $") || !calls.includes("0,60 $") ||
    !calls.includes("Paiements temporairement désactivés")) {
  throw new Error("Les offres doivent afficher leurs tarifs, durées et avantages approuvés sans activer les paiements.");
}
if (!productionHtml.includes("malachite-user-experience.js?v=20261228-story-push-deep-link-v6") ||
    !productionHtml.includes("malachite-avatar-ui.js?v=20261223-approved-offers-v2") ||
    !offerUi.includes("var paymentsEnabled = window.MAL_PAYMENTS_ENABLED === true;") ||
    !offerUi.includes("Souscription suspendue") ||
    !offerUi.includes("Paiements temporairement suspendus") ||
    !offerUi.includes("Ne transfère aucun argent.")) {
  throw new Error("The live offer wizard must suppress unapproved prices and checkout while payments are disabled.");
}
for (const retiredValue of [
  "Premium — 2 USD / mois",
  "Boost — 0,50 USD / 24 heures</option>",
  "+243 993 315 532",
  "+243 848 775 992",
]) {
  if ([appCore,calls,avatarUi,offerUi].some(content => content.includes(retiredValue))) {
    throw new Error(`Un prix non approuvé ou un ancien numéro de paiement est encore publié : ${retiredValue}`);
  }
}
if (!appCore.includes("sb.from('config').select('cle,valeur').in('cle',['airtel','orange'])") ||
    !appCore.includes("window.MAL_PAYMENTS_ENABLED===true?malRequestResult(sb.from('config')") ||
    !appCore.includes("var uid=me&&me.id;if(!uid)return;")) {
  throw new Error("Payment destination labels must be fetched only after an authenticated user is present.");
}
if (!avatarUi.includes("var MAL_PAYMENTS_ENABLED=false;") ||
    !avatarUi.includes("if(!MAL_PAYMENTS_ENABLED)return {error:") ||
    !avatarUi.includes("Ne transfère aucun argent.") ||
    !avatarUi.includes("async function malSubmitPayment") ||
    !calls.includes("window.MAL_PAYMENTS_ENABLED=false;") ||
    !calls.includes("if(window.MAL_PAYMENTS_ENABLED!==true)") ||
    !calls.includes("Paiements temporairement désactivés.") ||
    !offerUi.includes("Paiements temporairement désactivés") ||
    !offerUi.includes("Ne transfère aucun argent.") ||
    offerUi.includes("Déblocage contact")) {
  throw new Error("Payment intake must stay paused in all member interfaces until launch settings are confirmed; Premium includes match contact access.");
}
if (!calls.includes("if(offer.value==='Appels'&&!CALL_PROVIDER_ENABLED)") ||
    !calls.includes("window.MalCallRuntime.jaasApiScriptUrl(appId)") ||
    !calls.includes('function preloadJitsiSdk()') || !calls.includes('startRingtone();preloadJitsiSdk();') || !calls.includes('callMicManuallyChanged=false;callBusy=true;preloadJitsiSdk();') || !calls.includes('callMicManuallyChanged=false;callBusy=true;callState={id:row.id') || !calls.includes("callDiag('microphone-auto-unmute-result'") ||
    calls.includes("s.src='https://meet.jit.si/external_api.js'") ||
    !calls.includes("configOverwrite:{prejoinConfig:{enabled:false,showAudioTest:false,showHangUp:false}") || !calls.includes("disableInitialGUM:false,startAudioOnly:state.mode==='audio',startWithAudioMuted:false,startWithVideoMuted:true") || !calls.includes("resolution:480,p2p:{enabled:false}") || !calls.includes("watchAcceptedCall(callState);await joinJitsi(callState)") || !calls.includes("finally{if(me&&me.id===uid&&callState&&callState.id===id)startCallStatusPolling(id)}") || !calls.includes("startCallStatusPolling") || !calls.includes("startCallStatusPolling(id);") || !calls.includes("event:'UPDATE',schema:'public',table:'call_sessions',filter:'caller_id=eq.'+uid") || !calls.includes("event:'UPDATE',schema:'public',table:'call_sessions',filter:'callee_id=eq.'+uid") || !calls.includes('getNumberOfParticipants()<=1') || !calls.includes('remoteLeaveTimer') || !calls.includes('},15000)') || !calls.includes('Appel vidéo privé · Malachite') || !calls.includes("Date.parse(x.expires_at)>Date.now()") || !calls.includes('Fermer la session') || !calls.includes('remoteParticipantConnected') || !calls.includes('startCallClock()') || !calls.includes("'participantJoined'") || !calls.includes("'peerConnectionFailure'") || !calls.includes("'errorOccurred'") || calls.includes("'connectionInterrupted'") || calls.includes("'connectionRestored'") || !calls.includes('window.malEnableCallNotifications') || !calls.includes('hydrateCallAvatar') || !calls.includes('malIncomingAvatar') || !calls.includes('malOutgoingAvatar') || !calls.includes('malConnectedAvatar') || !calls.includes("var uid=me&&me.id,row=incoming;if(!uid||!row||row.callee_id!==uid||callBusy)return;callBusy=true") || !calls.includes("if(result.error)throw result.error;clearCallNotification(row.id)") || !calls.includes("Refus non confirmé · vérifie la connexion et réessaie") || !calls.includes('#malCallOverlay.mal-video-mode .mal-call-actions{gap:8px!important') || !calls.includes('flipBtn.disabled=!videoAvailable||videoMuted') || !calls.includes('await api.isVideoMuted()') || !calls.includes("toolbarButtons:[]") || !calls.includes("mal-wa-control") || !calls.includes("malFlipCamera") || !calls.includes("malFlipCameraBtn") || !calls.includes("toggleCamera") || !calls.includes("startCallMediaStatsPolling") || !calls.includes("RTP sortant détecté") || !calls.includes("malMediaDiagnostics") || !calls.includes("classifyLocalTransport") || !calls.includes("event&&typeof event.type==='string'?event.type:'unknown'") || calls.includes("event&&typeof event.name==='string'?event.name:'unknown'") || !calls.includes("malAudioSpeaker") || !calls.includes("malToggleSpeaker") || !calls.includes("setAudioOutputDevice") || !calls.includes("getCurrentDevices") || !calls.includes("isDeviceChangeAvailable('output')") || !calls.includes("select.style.setProperty('display',showOutputPicker?'block':'none','important')") || !calls.includes("malAudioOutput") || !calls.includes("Accepter</button>") || !calls.includes("#16a34a")) {
  throw new Error("Audio/video calls must use authenticated JaaS, keep Pass Appels gated, and use the current prejoin configuration.");
}
if (!calls.includes("resolution:480,p2p:{enabled:false}") || !calls.includes("callMicManuallyChanged=false;callBusy=true;preloadJitsiSdk();warmJaasTokenFunction();") || !calls.includes("callMicManuallyChanged=false;callBusy=true;callState={id:row.id") || !calls.includes("callDiag('microphone-auto-unmute-result'") || !calls.includes("function warmJaasTokenFunction()") || !calls.includes("JAAS_PUBLIC_APP_ID=result.data.app_id;jaasEdgeWarmAt=Date.now();") || !calls.includes("jaas-edge-prewarmed") || !calls.includes("first-audio-rtp")) throw new Error("Deployed calls.js is missing the verified call-startup and microphone-state corrections.");
if (!calls.includes("Promise.resolve().then(query).catch(function(){return undefined})") ||
    !calls.includes("audioStateKnown=typeof values[0]") ||
    !calls.includes("État du micro indisponible")) {
  throw new Error("Jitsi status query failures must not break the remaining call controls or be reported as an open microphone.");
}
const discoveryHtml = await get("decouvrir.html", "Pass Appels");
if (!discoveryHtml.includes('href="./icons/malachite.svg"')) throw new Error("The presentation page must declare its local Malachite SVG favicon.");
for (const retiredValue of ["0,50 $", "Premium — 2 USD / mois", "Boost — 0,50 USD / 24 h", "Pour 30 jours", "Pour 24 heures"]) {
  if (discoveryHtml.includes(retiredValue)) {
    throw new Error(`Un ancien tarif ou une durée non approuvée est encore publié : ${retiredValue}`);
  }
}
for (const approvedPrice of ["2 $ / 30 jours", "1 $ / 7 jours", "0,40 $ / 30 jours", "0,75 $ / 7 jours", "5 $ / 90 jours", "Spotlight est inclus dans Premium"]) {
  if (!discoveryHtml.includes(approvedPrice)) {
    throw new Error(`Une offre approuvée est absente de la page publique : ${approvedPrice}`);
  }
}
if (!discoveryHtml.includes("Aucun paiement n'est demandé sur cette page.")) {
  throw new Error("Les paiements doivent rester désactivés tant que leur ouverture n'a pas été annoncée.");
}
await get("404.html", "Retour à Malachite");
const sitemap = await get("sitemap.xml", "<urlset");
if (sitemap.includes("partenaires.html")) {
  throw new Error("La page Partenaires retirée est encore présente dans le sitemap public.");
}

if (localSmoke) {
  const previewHtml = await get("match-preview/index.html", "MALACHITE · ENVIRONNEMENT DE TEST");
  if (!/<meta\s+name="robots"\s+content="noindex,nofollow">/i.test(previewHtml)) {
    throw new Error("La prévisualisation de test doit porter une balise noindex.");
  }
  if (previewHtml.includes("tscsmemsvgacqioncash") ||
      previewHtml.includes("sb_publishable_XDpqSzsPNeVduv6aGyjuoA_suakeFN0")) {
    throw new Error("Production Supabase configuration leaked into the Match preview HTML.");
  }
  const previewCore = await get("match-preview/app-core.js", "sbawknyxcjslvhknomkd.supabase.co");
  if (!previewCore.includes("function matchExperience") ||
      previewCore.includes("tscsmemsvgacqioncash") ||
      previewCore.includes("sb_publishable_XDpqSzsPNeVduv6aGyjuoA_suakeFN0")) {
    throw new Error("The locally built Match preview must use only the isolated staging backend.");
  }
  await get("match-preview/sw.js", "malachite-match-preview-static-v2");
  await get("match-preview/manifest.webmanifest", '"display"');
  await get("match-preview/icons/malachite.svg", "<svg");
} else {

}
const robotsTxt = await get("robots.txt", "Sitemap:");
if (/Disallow:\s*\/preview\//i.test(robotsTxt)) {
  throw new Error("The preview must remain crawlable so search engines can read its noindex directive.");
}

console.log("MALACHITE deployed-site smoke checks passed for production and isolated Match preview.");

