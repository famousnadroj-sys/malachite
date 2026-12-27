// PWA release cache generation 473 includes app-core v6 and the call-push retry guard.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const settingsMigrationPath = 'supabase/migrations/20261214112745_malachite_user_app_settings_sync.sql';
if (!fs.existsSync(settingsMigrationPath) || fs.existsSync('supabase/migrations/20261214121500_malachite_user_app_settings_sync.sql')) {
  throw new Error('App settings migration filename must match the applied production migration version 20261214112745.');
}
const referralPreviewMigration = fs.readFileSync('supabase/migrations/20261124170000_harden_call_and_referrer_access.sql', 'utf8');
const referralPreviewDefinition = referralPreviewMigration.split('create or replace function public.get_malachite_referrer_preview(p_referrer_id uuid)')[1]?.split('$function$;')[0] || '';
for (const required of ['coalesce(p.profile_private, false) = false', 'not private.is_suspended(p.id)', 'not private.is_suspended(auth.uid())', 'not private.is_blocked_with(p.id)', 'p.prenom, p.username', 'limit 1']) {
  if (!referralPreviewDefinition.includes(required)) throw new Error('Referral preview must remain limited to public, non-suspended, non-blocked identity fields: ' + required);
}
if (/email|telephone|phone|date_naissance|avatar|photo_url/i.test(referralPreviewDefinition)) throw new Error('Referral preview must not expose contact details or private profile fields.');
const messagePushMigration = fs.readFileSync('supabase/migrations/20261221130000_member_message_push.sql', 'utf8');
const messagePushFunction = fs.readFileSync('supabase/functions/malachite-message-push/index.ts', 'utf8');
const messagePushClient = fs.readFileSync('malachite-message-push.js', 'utf8');
if (!messagePushMigration.includes('trg_enqueue_member_message_push') ||
    !messagePushMigration.includes('claim_message_push') ||
    !messagePushMigration.includes('message_push_enabled') ||
    !messagePushMigration.includes('message_push_subscriptions') ||
    messagePushMigration.includes('call_push_subscriptions') ||
    !messagePushFunction.includes('x-malachite-hook') ||
    !messagePushFunction.includes('message_push_enabled !== true') ||
    !messagePushFunction.includes('auth.getUser(token)') ||
    messagePushFunction.includes('call_push_subscriptions') ||
    messagePushFunction.includes('message.texte') ||
    !messagePushClient.includes('malachite-message-push')) {
  throw new Error('Member message push must use isolated authenticated subscriptions, honor account opt-in, avoid message-content leakage, and use an idempotent queue.');
}
const html = fs.readFileSync('index.html', 'utf8');
if (!html.includes('id="mal-public-first-paint"') ||
    !html.includes('Présentation publique de MALACHITE') ||
    !html.includes('id="mal-startup-recovery-note"') ||
    !html.includes('timer=window.setTimeout(failed,16000)')) {
  throw new Error('The public presentation must remain visible during dependency and session recovery, with a bounded CDN fallback window.');
}


if (!html.includes('id="malachite-quiet-romantic-polish-v1"') ||
    !html.includes('--mal-rose-deep:#a91d50') ||
    !html.includes('prefers-reduced-motion:reduce') ||
    !html.includes('main#v .mal-profile-card') ||
    !html.includes('main#v .m.out')) {
  throw new Error('The quiet romantic visual polish must preserve the rose identity, profile/chat styling and reduced-motion accessibility.');
}
const polishBlock = html.split('id="malachite-quiet-romantic-polish-v1"')[1]?.split('</style>')[0] || '';
if (!polishBlock || /@keyframes|animation:\s*[^n]|transition:\s*[^n]|transform:\s*(?:translate|scale|rotate)/i.test(polishBlock)) {
  throw new Error('The visual polish must remain static and must not reintroduce decorative motion or layout movement.');
}


const usernameLoginSource = fs.readFileSync('supabase/functions/username-login/index.ts', 'utf8');
const expectedBearerParser = String.raw`authHeader.replace(/^Bearer\s+/i, "")`;
const malformedBearerParser = String.raw`authHeader.replace(/^Bearer\\s+/i, "")`;
const bearerToken = new RegExp(String.raw`^Bearer\s+(.+)$`, 'i').exec('Bearer malachite-test')?.[1];
if (!usernameLoginSource.includes(expectedBearerParser) ||
    usernameLoginSource.includes(malformedBearerParser) ||
    bearerToken !== 'malachite-test') {
  throw new Error('Username availability checks must correctly extract a Bearer token so members can keep their own username.');
}

const coreSource = fs.readFileSync('app-core.js', 'utf8');
if (!coreSource.includes('var coverRecovery=avatarCover?') || !coreSource.includes('malRefreshAvatar(this,this.dataset.profileId)') || !coreSource.includes('malRefreshProfilePhoto(this,this.dataset.profileId,0)')) {
  throw new Error('Découvrir profile cards must recover expired avatar and signed-photo URLs without hiding the profile.');
}
if (!coreSource.includes('autoplay loop muted playsinline preload="metadata"') || !coreSource.includes('Activer le son')) throw new Error('Welcome video must autoplay muted in a loop with an optional sound control.');
const discoverySource = fs.readFileSync('decouvrir.html', 'utf8');
if ((discoverySource.match(/autoplay loop muted playsinline preload="metadata"/g) || []).length !== 2 || !discoverySource.includes('IntersectionObserver') || !discoverySource.includes('Couper le son')) throw new Error('Discovery promo videos must autoplay muted in a loop, pause offscreen, and offer an optional sound toggle.');

if (!coreSource.includes('function scheduleMessageChannelReconnect()') ||
    !coreSource.includes('Math.min(30000,1000*Math.pow(2,Math.min(msgReconnectAttempt,5)))') ||
    !coreSource.includes("if(msgChannel!==channel)return;") ||
    !coreSource.includes("scheduleMessageChannelReconnect();") ||
    !coreSource.includes("subOn=false;msgRealtimeReady=false;\n  restartPresence();sub();startBackgroundTaskTimers();")) {
  throw new Error('Realtime messaging must recover closed channels with bounded backoff and avoid stale channel callbacks.');
}
if (!coreSource.includes('function schedulePresenceReconnect()') ||
    !coreSource.includes('Math.min(30000,1000*Math.pow(2,Math.min(presenceReconnectAttempt,5)))') ||
    !coreSource.includes('if(presenceChannel!==channel)return') ||
    !coreSource.includes("subOn=false;msgRealtimeReady=false;\n  restartPresence();sub();startBackgroundTaskTimers();")) {
  throw new Error('Member presence must recover closed channels with bounded backoff and ignore stale channel callbacks.');
}
if (!coreSource.includes('function scheduleTypingReconnect(id)') ||
    !coreSource.includes('Math.min(30000,1000*Math.pow(2,Math.min(typingReconnectAttempt,5)))') ||
    !coreSource.includes('if(typingChannel!==channel)return') ||
    !coreSource.includes('function closeTypingChannel()') ||
    !coreSource.includes('clearTimeout(typingReconnectTimer)')) {
  throw new Error('Typing indicator channels must reconnect safely and stop retrying when a conversation closes.');
}

// Keep the deployed shell and its service-worker routing list aligned with real files.
function assertLocalAssetExists(raw, origin) {
  if (!raw || /^(?:[a-z]+:|\/\/|#|data:)/i.test(raw)) return;
  const pathname = raw.split(/[?#]/, 1)[0];
  if (!pathname) return;
  const normalized = path.posix.normalize(path.posix.join(path.posix.dirname(origin), pathname));
  const target = normalized === '.' || normalized === './' ? 'index.html' : normalized.replace(/^\.\//, '');
  if (!fs.existsSync(target)) throw new Error('Missing local runtime asset referenced by ' + origin + ': ' + raw + ' (' + target + ')');
}
for (const match of html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)) {
  assertLocalAssetExists(match[1], 'index.html');
}
for (const match of html.matchAll(/<link\b[^>]*\bhref=["']([^"']+)["'][^>]*>/gi)) {
  const tag = match[0];
  if (/\brel=["'](?:stylesheet|icon|manifest|preload|modulepreload)["']/i.test(tag)) assertLocalAssetExists(match[1], 'index.html');
}
const workerSourceForAssets = fs.readFileSync('sw.js', 'utf8');
const appShellBlock = workerSourceForAssets.match(/const APP_SHELL = \[([\s\S]*?)\];/);
if (!appShellBlock) throw new Error('Service-worker static asset list is missing.');
for (const match of appShellBlock[1].matchAll(/["']([^"']+)["']/g)) {
  assertLocalAssetExists(match[1], 'sw.js');
}

const photoShareSource = coreSource.slice(coreSource.indexOf('function malBoundedFetch(url,timeoutMs,label)'), coreSource.indexOf('function malRequestResult(query,timeoutMs,label)'));
if (!photoShareSource.includes('controller.abort()') || !photoShareSource.includes('response.ok') || !photoShareSource.includes('timeoutMs||12000')) throw new Error('Photo download/share requests must abort after a bounded timeout and reject HTTP errors.');
if (!coreSource.includes('Date.now()-rdvPolledAt>300000')) throw new Error('Background rendezvous polling must be throttled to five minutes outside the RDV tab.');
if (!coreSource.includes("sb.from('messages').select('id,de,a,texte,created_at,media_type').or('de.eq.'+uid+',a.eq.'+uid)") ||
    !coreSource.includes('var uid=me&&me.id;') ||
    !coreSource.includes('if(!me||me.id!==uid||document.hidden)return;')) {
  throw new Error('Background message polling must be account-scoped before and after asynchronous reads.');
}
if (!coreSource.includes("sb.from('messages').select('id,de,a,texte,created_at,media_type').or('de.eq.'+uid+',a.eq.'+uid).order('id',{ascending:false}).limit(200)") ||
    !coreSource.includes("if(!me||me.id!==uid||tab!=='chat'||open||listGeneration!==chatListGeneration||listNavGeneration!==malNavigationGeneration)return;")) {
  throw new Error('Conversation list reads must be scoped to the captured account, ordered by a stable message cursor, and discard stale responses.');
}
if (!coreSource.includes('chatListLoading?') || !coreSource.includes('chatListLoadError?') || !coreSource.includes('chatListLoading=true;chatListLoadError=false;')) {
  throw new Error('The conversation list must distinguish loading, empty and failed states.');
}
const chatNavigation = coreSource.slice(coreSource.indexOf('function go(t,forceRefresh)'), coreSource.indexOf("sb.auth.onAuthStateChange"));
if (!chatNavigation.includes("if(open)refreshTask=refreshTask.catch(") || chatNavigation.includes("if(open)return refreshTask.catch(")) {
  throw new Error('Opening a conversation must paint its loading state immediately and pass through shared navigation error/finalization handling.');
}
if (!coreSource.includes("document.body.classList.toggle('mal-chat-mode',!!(me&&tab==='chat'))")) {
  throw new Error('The floating mascot must stay out of the entire Messages area, including the conversation list.');
}
if (!coreSource.includes('var malLastRenderedHTML=null,malLastRenderedTab=null;') ||
    !coreSource.includes('malLastRenderedTab!==tab||malLastRenderedHTML!==malPageHTML')) {
  throw new Error('Identical page snapshots must not replace the live DOM and restart layout/entrance work.');
}
const startupBackground = coreSource.slice(coreSource.indexOf('var backgroundTimer=window.setTimeout(function(){'), coreSource.indexOf('},350);'));
if (!startupBackground || ['loadRdv()','loadAns()','loadMyAvis()','loadMatchData()'].some(function(call){return startupBackground.includes(call)})) {
  throw new Error('Startup must defer non-current-tab data requests instead of competing with first interaction.');
}
if (!coreSource.includes('Promise.allSettled([loadAns(),loadMatchData()])') ||
    !coreSource.includes("if(t==='me'){") || !coreSource.includes('function malLoadDiscoveryExtras(uid)')) {
  throw new Error('Match and profile review data must load when their tabs are opened.');
}

if (!coreSource.includes("var items=[['home','Découvrir'],['match','Match'],['chat','Messages'],['offres','Offres'],['me','Mon espace'],['more','Plus']]") ||
    !coreSource.includes("var active=x[0]==='more'?['search','calls','rdv','adm','business'].indexOf(tab)>=0:tab===x[0]")) {
  throw new Error('The member navigation must keep the five primary destinations visible and expose secondary destinations through the accessible Plus menu.');
}
if (coreSource.includes("['payment','Paiement']") || !html.includes('malachite-fixed-bottom-navigation-v1')) {
  throw new Error('The duplicate Payment tab must be removed and the fixed no-scroll mobile navigation must be present.');
}
if (!coreSource.includes("payment:offres") || !coreSource.includes('class="mal-invite-row"') ||
    !coreSource.includes('window.malShareOpen')) {
  throw new Error('Payment access must remain connected to the offers/payment page and member invitations must remain available.');
}
if (!coreSource.includes("function hearts(){/* Celebration stays in the dialog; no floating DOM particles. */}") ||
    !coreSource.includes("className='wel'") ||
    !coreSource.includes('MALACHITE · LUBUMBASHI') ||
    !coreSource.includes("document.querySelector('#v .mal-discover-photo-strip')") || !coreSource.includes("document.querySelectorAll('#v .mal-discover-preview-grid')") || !coreSource.includes('malDiscoverAutoStrip.scrollLeft+=delta*0.012') || !coreSource.includes('grid.scrollLeft-=delta*0.045') || !coreSource.includes('rows.slice(0,6).map(discoverCard)')) {
  throw new Error('The original illustrated discovery experience and welcome effects must remain available.');
}
const shareSource = fs.readFileSync('malachite-share.js', 'utf8');
if (!shareSource.includes('#D81B60') || shareSource.includes('#17634c')) {
  throw new Error('The share sheet must use Malachite original rose identity.');
}
if (!html.includes('id="malachite-original-experience-v194"') ||
    !html.includes('content="#D81B60"') ||
    html.includes('malachite-professional-experience-v193') ||
    html.includes('malachite-professional-public-auth-v1')) {
  throw new Error('Original rose identity and illustrated public/auth experience must be restored.');
}

const supabaseCdnUrls = [
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js',
  'https://unpkg.com/@supabase/supabase-js@2.120.1/dist/umd/supabase.js',
];
for (const url of supabaseCdnUrls) {
  if (!html.includes(url)) throw new Error('Supabase startup must use the published UMD asset path: ' + url);
}
const dependencyLoader = html.split('<script id="malachite-dependency-loader">')[1]?.split('</script>')[0] || '';
if (html.includes('supabase.min.js') ||
    !dependencyLoader.includes('cdns.forEach(function(url)') ||
    !dependencyLoader.includes('var pending=cdns.length,settled=false,scripts=[];') ||
    !dependencyLoader.includes('window.setTimeout(failed,16000)') ||
    !dependencyLoader.includes('if(pending===0)') ||
    !dependencyLoader.includes('startCore();')) {
  throw new Error('Supabase CDN fallbacks must race in parallel, start the app on the first valid response, and fail cleanly after bounded timeouts.');
}
for (const asset of ['./app-core.js?v=20261227-staging-safety-hardening-v6', './calls.js?v=20261227-unified-notification-activation-v2']) {
  const marker = '<link rel="preload" as="script" href="' + asset + '"';
  const matches = html.split(marker).length - 1;
  if (matches !== 1) throw new Error('Critical app module must be preloaded exactly once: ' + asset);
}
if (!html.includes('href="./app-core.js?v=20261227-staging-safety-hardening-v6" fetchpriority="high"') ||
    !html.includes('href="./calls.js?v=20261227-unified-notification-activation-v2" fetchpriority="low"')) {
  throw new Error('App core must preload at high priority and calls at low priority without competing with startup.');
}
const updateAppCore = fs.readFileSync('app-core.js', 'utf8');
if (!updateAppCore.includes('window.malCheckForServiceWorkerUpdate=function()') ||
    !updateAppCore.includes('registration.update().then(function(){offerUpdate(registration)')) {
  throw new Error('Manual refresh must be able to request a fresh Service Worker update check.');
}
const swUpdateLifecycle = coreSource.slice(coreSource.indexOf('function initSW()'), coreSource.indexOf('\ninitSW();'));
if (!swUpdateLifecycle.includes('function schedulePeriodicUpdateCheck()') ||
    !swUpdateLifecycle.includes('if(document.hidden)return;') ||
    !swUpdateLifecycle.includes('clearTimeout(updateCheckTimer)') ||
    !swUpdateLifecycle.includes('window.setTimeout(function(){updateCheckTimer=null;runPeriodicUpdateCheck()},900000)') ||
    swUpdateLifecycle.includes('setInterval(function(){reg.update()')) {
  throw new Error('Periodic service-worker update checks must pause while the page is hidden and resume without overlapping timers.');
}
const backgroundTaskBlock = coreSource.slice(coreSource.indexOf('var backgroundTaskTimers='), coreSource.indexOf('function sub(){'));
if (!backgroundTaskBlock.includes('function stopBackgroundTaskTimers()') ||
    !backgroundTaskBlock.includes('if(!me||document.hidden)return;') ||
    !backgroundTaskBlock.includes('function startBackgroundTaskTimers()') ||
    !backgroundTaskBlock.includes("scheduleBackgroundTask('poll',poll,120000)") ||
    !backgroundTaskBlock.includes("scheduleBackgroundTask('match',function(){if(tab!=='chat')matchPoll()},300000)") ||
    !backgroundTaskBlock.includes("scheduleBackgroundTask('beat',beat,120000)") ||
    /setInterval\s*\(/.test(backgroundTaskBlock)) {
  throw new Error('Background polling and presence timers must pause while Malachite is hidden and resume when visible.');
}
const matchPollBlock = coreSource.slice(coreSource.indexOf('var matchPollBusy=false,matchPollCursor=0,matchPollKnown={};'), coreSource.indexOf('\nfunction ago(t)'));
if (!matchPollBlock.includes('function resetMatchPollState(){mset=null;matchPollKnown={};matchPollCursor=0}') ||
    !coreSource.includes('if(previousId!==(nextUser&&nextUser.id)){resetMatchPollState();') ||
    !coreSource.includes('if(previousId!==(next&&next.id))resetMatchPollState();') ||
    !matchPollBlock.includes('var count=Math.min(12,likedIds.length)') ||
    !matchPollBlock.includes('likedIds[(start+i)%likedIds.length]') ||
    !matchPollBlock.includes('matchPollCursor=(start+count)%likedIds.length') ||
    !matchPollBlock.includes('Object.assign({},mset||{})') ||
    !matchPollBlock.includes('Object.assign({},matchPollKnown)') ||
    !matchPollBlock.includes('if(known[id]&&!previous&&now)') ||
    matchPollBlock.includes('.slice(0,12)')) {
  throw new Error('Background Match checks must rotate through all liked profiles in bounded batches without losing notification state.');
}
const discoveryExtras = coreSource.slice(coreSource.indexOf('function malLoadDiscoveryExtras(uid){'), coreSource.indexOf('async function loadInternal(force){'));
const rdvLoader = coreSource.slice(coreSource.indexOf('async function loadRdv(){'), coreSource.indexOf('\nfunction rdv(){'));
if (!rdvLoader.includes(".select('id,de,a,quand,statut,lieu,lien_carte,message')") ||
    !rdvLoader.includes(".limit(100)") || !rdvLoader.includes(".or('de.eq.'+uid+',a.eq.'+uid)")) {
  throw new Error('Appointment polling must select only rendered fields and use a bounded result set.');
}
if (!discoveryExtras.includes('Photo signing is non-critical') ||
    discoveryExtras.includes('await Promise.allSettled([othersPhotos])')) {
  throw new Error('Discovery photo signing must remain asynchronous and must not block tab readiness.');
}
const notificationSource = fs.readFileSync('malachite-user-experience.js', 'utf8');
if (!notificationSource.includes('refreshInbox(false); }, 30000);') ||
    notificationSource.includes('refreshInbox(true); }, 30000);')) {
  throw new Error('Periodic notification refresh must respect the inbox cache instead of forcing duplicate database reads.');
}
const subscriptionBlock = coreSource.slice(coreSource.indexOf('function sub(){'), coreSource.indexOf('var cel={'));
if (!subscriptionBlock.includes('startBackgroundTaskTimers()') ||
    !subscriptionBlock.includes('stopBackgroundTaskTimers()') ||
    subscriptionBlock.includes('setInterval(poll,120000)') ||
    subscriptionBlock.includes('setInterval(beat,120000)')) {
  throw new Error('Background task lifecycle must be visibility-aware and avoid permanent intervals.');
}
const startupWorker = fs.readFileSync('sw.js', 'utf8');
if (!/const CACHE = [\"']malachite-static-v\d+[\"'];/.test(startupWorker) ||
    !startupWorker.includes('const isAppHome = url.pathname === scopePath || url.pathname === scopePath + "index.html";') ||
    !startupWorker.includes('if (!isAppHome)') ||
    !startupWorker.includes('const cached = await cache.match(request)') ||
    !startupWorker.includes('const response = await fetch(request, { cache: "no-cache" })')) {
  throw new Error('The service worker must serve the verified release cache immediately and fetch assets only on cache misses.');
}
if (startupWorker.includes('supabase.min.js') || !startupWorker.includes('dist/umd/supabase.js')) {
  throw new Error('The service worker must cache the valid Supabase UMD asset path.');
}
const startupAuthRecovery = fs.readFileSync('app-core.js', 'utf8');
if (!startupAuthRecovery.includes('function malFailStartup(message)') ||
    !startupAuthRecovery.includes('window.malShowStartupRecovery(malStartupMessage,true);') ||
    !fs.readFileSync('index.html', 'utf8').includes('function showRecovery(message,force)')) {
  throw new Error('A blocked session check must dismiss progress before rendering and force the independent recovery screen.');
}
if (!startupAuthRecovery.includes('async function malReadSessionWithRetry()') ||
    !startupAuthRecovery.includes('if(malSessionReadPromise)return malSessionReadPromise') ||
    !startupAuthRecovery.includes('Promise.race([sessionPromise,timeoutPromise])') ||
    !startupAuthRecovery.includes("window.setTimeout(function(){reject(new Error('La vérification de la session Supabase dépasse le délai autorisé.'))},3500)") ||
    !startupAuthRecovery.includes("malFailStartup('La vérification de ta session prend trop de temps. Vérifie ta connexion puis réessaie.')") ||
    !startupAuthRecovery.includes('Connexion non vérifiée. Vérifie Internet puis réessaie.') ||
    !startupAuthRecovery.includes('onclick="window.location.reload()"') ||
    !startupAuthRecovery.includes("if(!me&&mode==='landing'){") ||
    !startupAuthRecovery.includes('malStartupPending=false;malAuthBooted=true;') ||
    !startupAuthRecovery.includes('malStartupPending=true;malAuthBooted=false;')) {
  throw new Error('Supabase session restoration must have a bounded timeout and a reload recovery instead of waiting forever or showing a false signed-out state.');
}
if (!startupAuthRecovery.includes("window.addEventListener('click',malActivateNavigation,true)") ||
    !startupAuthRecovery.includes("node.matches('nav#nav button[data-k]')") ||
    !startupAuthRecovery.includes('window.__malStableNavigationBound') ||
    startupAuthRecovery.includes("document.addEventListener('touchend',malActivateNavigation") ||
    startupAuthRecovery.includes("document.addEventListener('pointerup',malActivateNavigation") ||
    !startupAuthRecovery.includes('malBindStableNavigation();') ||
    startupAuthRecovery.includes('function malBindNavigationButton(button)') ||
    !startupAuthRecovery.includes('function malHasAdminHint(uid)') ||
    !startupAuthRecovery.includes('malSetAdminHint(uid,allowed);') ||
    !startupAuthRecovery.includes("sessionStorage.getItem('malachite:fast-home:v2')") ||
    !startupAuthRecovery.includes("snap.version!==MAL_FAST_HOME_VERSION") ||
    startupAuthRecovery.includes('malFounderLandingDone')) {
  throw new Error('Persistent delegated navigation, versioned home markup, and restored-tab behavior are required.');
}


const callAuthSource = fs.readFileSync('calls.js', 'utf8');
const appAuthListenerStart = startupAuthRecovery.indexOf("sb.auth.onAuthStateChange(function(e,s){");
const appAuthListenerEnd = startupAuthRecovery.indexOf("\nvar malResumeBusy", appAuthListenerStart);
const appAuthListener = startupAuthRecovery.slice(appAuthListenerStart, appAuthListenerEnd);
const appDeferredOffset = appAuthListener.indexOf("window.setTimeout(function(){");
if (appAuthListenerStart < 0 || appAuthListenerEnd <= appAuthListenerStart || appDeferredOffset < 0) {
  throw new Error('All non-initial app auth lifecycle work must be deferred outside the Supabase auth callback.');
}
const appSynchronousAuthPrefix = appAuthListener.slice(0, appDeferredOffset);
if (!appSynchronousAuthPrefix.includes("malRecoverInitialSession(s)") ||
    /\b(load|loadChat|draw|restoreMalView|malRenderNavigation|stopPresence|closeTypingChannel)\s*\(/.test(appSynchronousAuthPrefix.replace("malRecoverInitialSession(s)", ""))) {
  throw new Error('App auth callback may only capture INITIAL_SESSION and defer all other UI, cleanup and data work.');
}
const callAuthListenerStart = callAuthSource.indexOf("sb.auth.onAuthStateChange(function(event,session){");
const callAuthListenerEnd = callAuthSource.indexOf("window.addEventListener('online'", callAuthListenerStart);
const callAuthListener = callAuthSource.slice(callAuthListenerStart, callAuthListenerEnd);
const callDeferredOffset = callAuthListener.indexOf("window.setTimeout(function(){");
if (callAuthListenerStart < 0 || callAuthListenerEnd <= callAuthListenerStart || callDeferredOffset < 0) {
  throw new Error('Call and admin realtime auth work must be deferred outside the Supabase auth callback.');
}
const callSynchronousAuthPrefix = callAuthListener.slice(0, callDeferredOffset);
if (/\b(stopCallInbox|stopPaymentRealtime|finishCall|startInbox|startPaymentRealtime|sb\.(rpc|from|channel|removeChannel))\s*\(/.test(callSynchronousAuthPrefix)) {
  throw new Error('Call auth callback must not start Supabase operations or call lifecycle work synchronously.');
}
if (!callAuthSource.includes("var access=await malCallRequestResult(sb.rpc('malachite_ai_manager_is_admin'),8000,'Vérification des droits administrateur')") ||
    !callAuthSource.includes("access.data!==true") ||
    !callAuthSource.includes("window.MAL_PAYMENTS_ENABLED=false;")) {
  throw new Error('Deferred admin realtime must retain server-side authorization and payments must remain disabled.');
}

const androidReleaseWorkflow = fs.readFileSync('.github/workflows/android-debug.yml', 'utf8');
if (!androidReleaseWorkflow.includes('publish_release:') ||
    !androidReleaseWorkflow.includes("inputs.publish_release == true") ||
    androidReleaseWorkflow.includes("github.event_name == 'push'")) {
  throw new Error('A signed Android release must require an explicit manual workflow dispatch confirmation.');
}
const nativeAndroidActivity = fs.readFileSync('app/src/main/java/com/malachite/app/MainActivity.kt', 'utf8');
if (!nativeAndroidActivity.includes('downloadStallTimeoutMs = 120_000L') ||
    !nativeAndroidActivity.includes('lastDownloadProgressAt') ||
    !nativeAndroidActivity.includes('cancelUpdateDownload()') ||
    !nativeAndroidActivity.includes('isAllowedUpdateUrl') ||
    !nativeAndroidActivity.includes('PAUSED_WAITING_FOR_NETWORK')) {
  throw new Error('Native Android updater must allow cancellation, reject stalled downloads, explain network pauses and restrict APK URLs.');
}

const manualUpdateBridgeSource = fs.readFileSync('malachite-user-experience.js', 'utf8');
const manualRefreshHandler = manualUpdateBridgeSource.indexOf("button.addEventListener('click', function ()");
const nativeUpdateRequest = manualUpdateBridgeSource.indexOf("action: 'checkForUpdates'", manualRefreshHandler);
const browserRefreshFallback = manualUpdateBridgeSource.indexOf("if (!currentUser() || typeof window.go !== 'function')", manualRefreshHandler);
if (manualRefreshHandler < 0 || nativeUpdateRequest < manualRefreshHandler ||
    browserRefreshFallback < 0 || nativeUpdateRequest > browserRefreshFallback ||
    !manualUpdateBridgeSource.includes("window.MalachiteAudio.postMessage")) {
  throw new Error('Manual refresh must request a native Android update check when the bridge exists, then keep the browser refresh fallback.');
}

const frontendFiles = ['app-core.js', 'call-runtime.js', 'calls.js', 'malachite-avatar-ui.js', 'malachite-chat-ui.js', 'malachite-avatar-helper.js', 'malachite-living-engine.js', 'malachite-premium-profiles.js', 'malachite-user-experience.js'];
const frontendScripts = frontendFiles.map((file) => fs.readFileSync(file, 'utf8'));
const frontend = [html, ...frontendScripts].join('\n');
const runtimeSource = fs.readFileSync('call-runtime.js', 'utf8');
if (!html.includes('call-runtime.js?v=20261210-call-runtime-v8') || !runtimeSource.includes('waitForMediaMuteState') || !runtimeSource.includes('ensureMediaUnmuted')) throw new Error('Call runtime cache key and media-state confirmation helper must be aligned.');
const callsSource = fs.readFileSync('calls.js', 'utf8');
if (!callsSource.includes('userNotificationPendingFor===uid') ||
    !callsSource.includes('userNotificationUserId===uid') ||
    !callsSource.includes('function stopUserNotifications()') ||
    callsSource.includes('var oldSub=window.sub;') ||
    !callsSource.includes('Keep optional call/notification services out of the profile-load and auth callback stack.') ||
    callsSource.includes('if(me){refreshCallProviderStatus();startPaymentRealtime()};')) {
  throw new Error('Optional call and user-notification services must start once per authenticated user, outside the auth/profile startup stack.');
}

const callNotificationWorker = fs.readFileSync('sw.js', 'utf8');
if (!callsSource.includes('function dismissIncoming(id)') ||
    !callsSource.includes('function expireIncoming(id)') ||
    !callsSource.includes('incomingExpiryTimer=setTimeout(function(){expireIncoming(row.id)') ||
    !callsSource.includes('notificationBridge.show=showIncomingCall') ||
    !callsSource.includes('function bindNotificationMessages()') ||
    !callsSource.includes('malachite-call-notification-action') ||
    !callNotificationWorker.includes('client.postMessage({') ||
    !callNotificationWorker.includes('const isCall = notificationData.type === "incoming_call"')) {
  throw new Error('Incoming call expiry and non-reloading notification actions must remain wired to the authenticated app.');
}
if (!html.includes('href="https://8x8.vc"') || !callsSource.includes('JAAS_PUBLIC_APP_ID=result.data.app_id') || !callsSource.includes('function preloadJitsiSdk()') || !callsSource.includes('startRingtone();preloadJitsiSdk();') || !callsSource.includes('callBusy=true;preloadJitsiSdk();') || callsSource.includes("JAAS_PUBLIC_APP_ID='vpaas-magic-cookie-")) {
  throw new Error('JaaS SDK must be preconnected and prewarmed only after an authenticated provider status returns its AppID and a call is offered.');
}
if (!callsSource.includes('state.joinTimeout=setTimeout') || !callsSource.includes('},45000)') || !callsSource.includes('state.remoteJoinTimeout=setTimeout') || !callsSource.includes('},60000)') || !callsSource.includes('clearTimeout(s.joinTimeout)') || !callsSource.includes('clearTimeout(s.remoteJoinTimeout)')) {
  throw new Error('JaaS connection and remote-participant waits must have bounded timeouts and deterministic teardown.');
}
if (!callsSource.includes("resolution:480,p2p:{enabled:false}") || !callsSource.includes("callMicManuallyChanged=false;callBusy=true;preloadJitsiSdk();warmJaasTokenFunction();") || !callsSource.includes("callMicManuallyChanged=false;callBusy=true;callState={id:row.id") || !callsSource.includes('ensureMediaUnmuted') || !callsSource.includes("callDiag('microphone-auto-unmute-result'")) throw new Error('Call startup must bypass P2P fallback and confirm automatic microphone intent for every new session.');
if (/\.from\(['"]call_sessions['"]\)\s*\.update/.test(callsSource) || !callsSource.includes("rpc('update_my_call_session_status'")) {
  throw new Error('Call status transitions must use the participant-scoped update_my_call_session_status RPC.');
}
if (!runtimeSource.includes('function withTimeout') || !callsSource.includes('MalCallRuntime.withTimeout') ||
    !callsSource.includes('function waitForJitsiMuteState') ||
    !callsSource.includes('waitForMediaMuteState') ||
    callsSource.includes('setTimeout(resolve,450)') ||
    !callsSource.includes('Le nouvel état du micro n’a pas été confirmé après 3 secondes') ||
    !callsSource.includes('Le nouvel état de la caméra n’a pas été confirmé après 3 secondes')) {
  throw new Error('Microphone and camera controls must wait for confirmed Jitsi mute state with a bounded timeout.');
}
const mediaStateContract = [
  "var queries=[function(){return api.isAudioMuted()},function(){return api.isAudioAvailable()},function(){return api.getRoomsInfo()},function(){return api.isVideoMuted()},function(){return api.isVideoAvailable()}]",
  ".map(function(query){return Promise.resolve().then(query).catch(function(){return undefined})})",
  "audioStateKnown=typeof values[0]==='boolean'&&typeof values[1]==='boolean'",
  "videoStateKnown=typeof values[3]==='boolean'&&typeof values[4]==='boolean'",
  "jitsiApi.addListener('audioMuteStatusChanged'",
  "jitsiApi.addListener('videoMuteStatusChanged'",
  'api.getConnectionStats()',
  'bitrate.audio',
];
for (const item of mediaStateContract) {
  if (!callsSource.includes(item)) throw new Error('Call media status must come from JaaS device/transport state, not from a button click: ' + item);
}
const callPushSource = fs.readFileSync('supabase/functions/malachite-call-push/index.ts', 'utf8');
for (const item of [
  'auth.getUser(token)',
  'body.action === "subscribe"',
  'user_id: auth.user.id',
  'body.action !== "notify"',
  'session.caller_id !== auth.user.id',
  'session.status !== "pending"',
  'webpush.sendNotification(',
  'status === 404 || status === 410',
  '.delete().eq("id", sub.id)',
  'return reply({ ok: true, sent, removed, failed });',
]) {
  if (!callPushSource.includes(item)) throw new Error('Call push must authenticate, target the pending callee session and report delivery outcomes: ' + item);
}
if (!callsSource.includes("notificationParams=new URLSearchParams(location.search)") ||
    !callsSource.includes("notificationParams.get('incoming_call')") ||
    !callsSource.includes("notificationParams.get('incoming_action')") ||
    !callsSource.includes(".eq('callee_id',uid).eq('status','pending')") ||
    !callsSource.includes(".eq('id',id).eq('callee_id',uid).eq('status','pending')") ||
    !serviceWorkerClickContract()) {
  throw new Error('Push answer action must reopen only the matching pending call for the signed-in callee.');
}
function serviceWorkerClickContract() {
  const source = fs.readFileSync('sw.js', 'utf8');
  return source.includes('const isCall = notificationData.type === "incoming_call"') &&
    source.includes('type: "malachite-call-notification-action"') &&
    source.includes('client.postMessage({') &&
    source.includes('event.action === "reject" ? "reject" : "answer"') &&
    source.includes('fallbackUrl.searchParams.set("incoming_call", id)') &&
    source.includes('self.clients.openWindow(fallbackUrl.href)') &&
    source.includes('const destinationUrl = new URL(notificationData.url || "./", self.registration.scope)') &&
    source.includes('self.clients.openWindow(destination)');
}
if (!callsSource.includes("window.malEnableCallNotifications=async function()") ||
    callsSource.includes("window.malEnableCallPush")) {
  throw new Error("The call notification opt-in button must invoke the implemented Push permission and subscription flow.");
}
const jaasTokenSource = fs.readFileSync('supabase/functions/malachite-jaas-token/index.ts', 'utf8');
const callRoomContract = [
  "room='Malachite-'+id.replace(/-/g,'')",
  "p_room:room",
  "if(row.status==='accepted'&&callState.caller&&!jitsiApi)joinJitsi(callState)",
  "watchAcceptedCall(callState);await joinJitsi(callState)",
  "const roomName = appId + \"/\" + session.room",
  "session.status !== \"accepted\"",
  "return reply({ jwt, domain: \"8x8.vc\", roomName, expires_in: tokenExpiry - now })",
];
for (const item of callRoomContract) {
  if (!(callsSource + '\\n' + jaasTokenSource).includes(item)) {
    throw new Error('Caller and recipient must use the same accepted, authenticated JaaS room: ' + item);
  }
}
const callWorkerSource = fs.readFileSync('sw.js', 'utf8');
for (const item of [
  'requireInteraction: isCall',
  'vibrate: isCall ? [500, 200, 500, 200, 500]',
  'image: data.image || undefined',
  'call_session_id: data.call_session_id || null',
]) {
  if (!callWorkerSource.includes(item)) {
    throw new Error('Incoming-call notification must retain its call alert, vibration, identity/photo and session handoff: ' + item);
  }
}
if (!callPushSource.includes('callerProfile?.prenom') ||
    !callPushSource.includes('callerImage || undefined') ||
    !callsSource.includes("dispatchIncomingCallPushWithRetry(created.id,uid,created.expires_at,1)") ||
    !callsSource.includes("action:'notify',session_id:sessionId")) {
  throw new Error('Incoming call push must carry caller identity/photo and be sent for the created call session.');
}
const clientMutationSource = frontend;
if (/\.from\(['"]prives['"]\)\s*\.(insert|upsert|update|delete)/.test(clientMutationSource) ||
    /\.from\(['"]login_names['"]\)\s*\.(insert|upsert|update|delete)/.test(clientMutationSource) ||
    /\.from\(['"]paiements['"]\)\s*\.(upsert|update|delete)/.test(clientMutationSource)) {
  throw new Error('Private preferences, username mappings and payment review must use trusted server paths.');
}
const profileDirectMutations = [...clientMutationSource.matchAll(/\.from\(['"]profiles['"]\)\s*\.(insert|upsert|update|delete)/g)];
if (profileDirectMutations.length !== 1 || !profileDirectMutations[0][0].includes('.update') || !clientMutationSource.includes("update({derniere_vue:")) {
  throw new Error('The only direct profile write may update derniere_vue for online presence.');
}
for (const item of [
  'var CALL_PROVIDER_ENABLED=false',
  'if(!CALL_PROVIDER_ENABLED)return false;',
  'if(!CALL_PROVIDER_ENABLED&&!(await refreshCallProviderStatus(true))){if(!me||me.id!==uid)return;alert(',
  "if(offer.value==='Appels'&&!CALL_PROVIDER_ENABLED)",
  "CALL_PROVIDER_ENABLED?'<option value=\"Appels\">Pass Appels — 1 USD / 7 jours</option>",
  'Temporairement indisponible',
]) {
  if (!callsSource.includes(item)) throw new Error('Private-call fail-closed guard missing: ' + item);
}
if (!callsSource.includes("var originalSub=window.sub;") || !callsSource.includes('Keep optional call/notification services out of the profile-load and auth callback stack.') || !callsSource.includes('startInbox();startPaymentRealtime();startUserNotifications();refreshCallProviderStatus();') || !callsSource.includes('if(!me||me.id!==uid)return;')) throw new Error('JaaS provider status and optional call services must start after authentication and profile loading without blocking the startup stack.');
if (!callsSource.includes('var callProviderStatusPromise=null') || !callsSource.includes('callProviderStatusResult?30000:5000') || !callsSource.includes('if(callProviderStatusPromise&&callProviderStatusFor===uid)return callProviderStatusPromise;')) throw new Error('Call-provider status checks must be coalesced and cached to avoid repeated network requests on navigation.');
if (!callsSource.includes("window.MAL_PAYMENTS_ENABLED=false;") ||
    !callsSource.includes("if(window.MAL_PAYMENTS_ENABLED!==true)") ||
    !callsSource.includes("Paiements temporairement désactivés.")) {
  throw new Error('Payment submissions must remain paused until launch settings are approved.');
}
if (callsSource.includes("s.src='https://meet.jit.si/external_api.js'") ||
    !callsSource.includes("s.src=scriptUrl") || !runtimeSource.includes("https://8x8.vc/'+appId+'/external_api.js") ||
    !callsSource.includes('if(!CALL_PROVIDER_ENABLED&&!(await refreshCallProviderStatus(true))){if(!me||me.id!==uid)return;alert(') ||
    !callsSource.includes('prejoinConfig:{enabled:false,showAudioTest:false,showHangUp:false}') || !callsSource.includes("startWithAudioMuted:false,startWithVideoMuted:true") || !callsSource.includes('disableInitialGUM:false') || callsSource.includes('disableInitialGUM:true') || !callsSource.includes("startAudioOnly:state.mode==='audio'") || !callsSource.includes('toolbarButtons:[]') || !callsSource.includes('window.malEnableCallNotifications') || !callsSource.includes('malCallTimer') || !callsSource.includes('mal-call-statusline') || !callsSource.includes('mal-wa-control') || !callsSource.includes('malFlipCamera') || !callsSource.includes('malFlipCameraBtn') || !callsSource.includes('toggleCamera') || !callsSource.includes('malAudioSpeaker') || !callsSource.includes('malToggleSpeaker') || !callsSource.includes('setAudioOutputDevice') || !callsSource.includes('getCurrentDevices') || !callsSource.includes('malAudioOutput') || !callsSource.includes('Accepter</button>') || !callsSource.includes('#16a34a') || !callsSource.includes("startCallStatusPolling(id);") || !callsSource.includes("event:'UPDATE',schema:'public',table:'call_sessions',filter:'caller_id=eq.'+uid") || !callsSource.includes("event:'UPDATE',schema:'public',table:'call_sessions',filter:'callee_id=eq.'+uid") || !callsSource.includes('getNumberOfParticipants()<=1') || !callsSource.includes('remoteLeaveTimer') || !callsSource.includes('},15000)') || !callsSource.includes('Appel vidéo privé · Malachite') || !callsSource.includes("Date.parse(x.expires_at)>Date.now()") || !callsSource.includes('Fermer la session') || !callsSource.includes('remoteParticipantConnected') || !callsSource.includes('startCallClock()') || !callsSource.includes("'participantJoined'") || !callsSource.includes("'peerConnectionFailure'") || !callsSource.includes("'errorOccurred'") || callsSource.includes("'connectionInterrupted'") || callsSource.includes("'connectionRestored'") || !callsSource.includes('hydrateCallAvatar') || !callsSource.includes('malIncomingAvatar') || !callsSource.includes('malOutgoingAvatar') || !callsSource.includes('malConnectedAvatar') || !callsSource.includes("if(!uid||!row||row.callee_id!==uid||callBusy)return;callBusy=true") || !callsSource.includes("if(result.error)throw result.error;clearCallNotification(row.id)") || !callsSource.includes("Refus non confirmé · vérifie la connexion et réessaie") || !callsSource.includes('#malCallOverlay.mal-video-mode .mal-call-actions{gap:8px!important') || !callsSource.includes('flipBtn.disabled=!videoAvailable||videoMuted') || !callsSource.includes('await api.isVideoMuted()') || !callsSource.includes('startCallMediaStatsPolling') || !callsSource.includes('classifyLocalTransport') || !callsSource.includes('malMediaDiagnostics') || !callsSource.includes('RTP sortant détecté') ||
    callsSource.includes('prejoinPageEnabled')) {
  throw new Error('JaaS calls must use the current authenticated provider and supported prejoin configuration.');
}
for (const [index, source] of frontendScripts.entries()) {
  const temp = path.join(os.tmpdir(), 'malachite-deferred-' + index + '.js');
  fs.writeFileSync(temp, source);
  const js = spawnSync(process.execPath, ['--check', temp], { encoding: 'utf8' });
  if (js.status !== 0) {
    process.stderr.write(js.stderr || js.stdout);
    process.exit(js.status || 1);
  }
}

const requiredFrontend = [
  "profiles').select(profileColumns)",
  "rpc('update_my_preferences',{p_preferences:pr})",
  "from('chat-media').upload",
  "from('profile-photos').upload",
  "createSignedUrl",
  "functions.invoke('admin-user-moderation'",
  'function mascotHint()',
  "persistSession:true",
  "function malStartupView()",
  "malSafeProfilePart('avatar',malAvatarPanel)+malSafeProfilePart('membres bloqués',blockedPanel)+",
  "avatar:avatarForSave",
  "mal-discover-avatar",
  'manifest.webmanifest',
  '@media(min-width:760px)',
];
for (const item of requiredFrontend) {
  if (!frontend.includes(item)) throw new Error('Frontend requirement missing: ' + item);
}
if (frontend.includes("profiles').select('*')")) throw new Error('Public profile query must not select private columns.');
if (!frontend.includes("insert({de:me.id,profil:id,motif:motif})")) throw new Error('Report must include the authenticated reporter id.');
if ((frontend.match(/storage\.from\('photos'\)\.upload/g) || []).length) throw new Error('New uploads must not use the legacy public photos bucket.');
if (/service[_-]?role|sb_secret_/i.test(html)) throw new Error('Privileged Supabase credentials must never appear in browser code.');
if (frontend.includes('contact_interdit')) throw new Error('Private message content must not be scanned to block contact details.');
if (!frontend.includes('id="malachite-chat-layout-v9"') || !frontend.includes('body.mal-chat-mode .chtop:before') || !frontend.includes('body.mal-chat-mode .mal-call-head')) throw new Error('Premium chat v9 styles are missing.');
if (!frontend.includes('id="mal-chat-fullscreen-restore-v2"') ||
    !frontend.includes('body.mal-chat-mode>header,body.mal-chat-mode>nav{display:none!important}') ||
    !frontend.includes('body.mal-chat-mode main#v{position:fixed!important;inset:0!important') ||
    !frontend.includes('body.mal-chat-mode .sendbar{position:relative!important') ||
    !frontend.includes('body.mal-chat-mode .sendbar .chat-composer #mi{display:block!important') ||
    !frontend.includes('body.mal-chat-mode .sendbar .chat-composer .chat-tool,body.mal-chat-mode .sendbar .chat-composer .chat-send{display:inline-flex!important')) {
  throw new Error('Full-screen conversation, text input and media controls must remain visible and usable.');
}
if (!frontend.includes('function persistMalView()') || !frontend.includes('function restoreMalView()')) {
  throw new Error('Chat navigation must survive a same-tab refresh.');
}
if (!frontend.includes('function sendSticker(emoji)') || !frontend.includes('m.media_type==="document"')) {
  throw new Error('Chat stickers and document rendering must remain available.');
}
if (!frontend.includes('createSignedUrl(path,3600,{download:true})')) {
  throw new Error('Private document downloads must use signed download URLs.');
}
if (frontend.includes('timer=setInterval(loadChat,4000)')) {
  throw new Error('Chat polling must not run every four seconds.');
}
if (!frontend.includes('target===me.id')) {
  throw new Error('Self-conversations must be blocked before message inserts.');
}


const serviceWorker = fs.readFileSync('sw.js', 'utf8');
const navigationStart = serviceWorker.indexOf('if (request.mode === "navigate") {');
const navigationEnd = serviceWorker.indexOf('const staticPaths', navigationStart);
const navigationSource = navigationStart >= 0 && navigationEnd > navigationStart ? serviceWorker.slice(navigationStart, navigationEnd) : '';
if (!navigationSource.includes('const cached = await cache.match("./")') ||
    !navigationSource.includes('if (cached) return cached;') ||
    !navigationSource.includes('const isAppHome = url.pathname === scopePath || url.pathname === scopePath + "index.html";') ||
    !navigationSource.includes('if (!isAppHome)') ||
    navigationSource.indexOf('if (!isAppHome)') > navigationSource.indexOf('const cached = await cache.match("./")') ||
    !navigationSource.includes('await cache.put(request, response.clone())') ||
    !navigationSource.includes('return cached || Response.error()') ||
    navigationSource.includes('AbortSignal.timeout(12000)')) {
  throw new Error('Navigation must serve the verified release shell from cache immediately without a network wait on every launch.');
}
const installStart = serviceWorker.indexOf('self.addEventListener("install"');
const messageStart = serviceWorker.indexOf('self.addEventListener("message"', installStart);
const installSource = installStart >= 0 && messageStart > installStart ? serviceWorker.slice(installStart, messageStart) : '';
const staticLookupStart = serviceWorker.indexOf('const staticPaths');
const staticLookupSource = staticLookupStart >= 0 ? serviceWorker.slice(staticLookupStart) : '';
if (!installSource || installSource.includes('skipWaiting') ||
    !serviceWorker.includes('event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();') ||
    !staticLookupSource.includes('const cached = await cache.match(request)') ||
    !staticLookupSource.includes('if (cached) return cached;') ||
    !staticLookupSource.includes('await cache.put(request, response.clone())') ||
    !staticLookupSource.includes('const response = await fetch(request, { cache: "no-cache" })') ||
    !staticLookupSource.includes('Serve cached files immediately') ||
    !serviceWorker.includes('AbortSignal.timeout(30000)') ||
    !serviceWorker.includes('attempt < 2')) {
  throw new Error('Static assets must be served from the verified release cache immediately and fetched only on cache misses; critical shell installation remains bounded and verified.');
}
if (!serviceWorker.includes('(auth|rest|storage|functions)') || !serviceWorker.includes('url.pathname')) {
  throw new Error('Supabase API and private data requests must stay outside the static asset cache.');
}
const serviceWorkerTemp = path.join(os.tmpdir(), 'malachite-sw.js');
fs.writeFileSync(serviceWorkerTemp, serviceWorker);
const serviceWorkerCheck = spawnSync(process.execPath, ['--check', serviceWorkerTemp], { encoding: 'utf8' });
if (serviceWorkerCheck.status !== 0) {
  process.stderr.write(serviceWorkerCheck.stderr || serviceWorkerCheck.stdout);
  process.exit(serviceWorkerCheck.status || 1);
}
const chatMediaPatch = fs.readFileSync('app-core.js', 'utf8');
const patchMediaStart = chatMediaPatch.indexOf('function patchMessageMedia(rows){');
const patchMediaEnd = chatMediaPatch.indexOf('async function resolveMessageMedia', patchMediaStart);
const patchMediaSource = patchMediaStart >= 0 && patchMediaEnd > patchMediaStart ? chatMediaPatch.slice(patchMediaStart, patchMediaEnd) : '';
if (!patchMediaSource.includes('new Map()') || !patchMediaSource.includes('nodeById.set') || !patchMediaSource.includes('indexById.set') || patchMediaSource.includes('Array.from(box.querySelectorAll')) {
  throw new Error('Chat media patching must index visible message nodes and message positions once, not rescan the DOM per photo.');
}
if (!frontend.includes("msgs.length-4") || !frontend.includes("fetchpriority") || !frontend.includes("Chargement de la photo")) {
  throw new Error('Recent conversation photos must load eagerly with high priority and show a loading state.');
}
const discoveryStart = frontend.indexOf('function discoverCard(p){');
const discoveryEnd = frontend.indexOf('function home()', discoveryStart);
const discoveryCardSource = discoveryStart >= 0 && discoveryEnd > discoveryStart ? frontend.slice(discoveryStart, discoveryEnd) : '';
if (!discoveryCardSource.includes('class="mal-discover-cover"') ||
    !discoveryCardSource.includes('loading="lazy"') ||
    !discoveryCardSource.includes('decoding="async"') ||
    discoveryCardSource.includes('background-image:url(')) {
  throw new Error('Discovery profile photos must use native lazy-loaded images rather than eager CSS backgrounds.');
}
const i18n = fs.readFileSync('i18n.js', 'utf8');
const i18nTemp = path.join(os.tmpdir(), 'malachite-i18n.js');
fs.writeFileSync(i18nTemp, i18n);
const i18nCheck = spawnSync(process.execPath, ['--check', i18nTemp], { encoding: 'utf8' });
if (i18nCheck.status !== 0) {
  process.stderr.write(i18nCheck.stderr || i18nCheck.stdout);
  process.exit(i18nCheck.status || 1);
}
for (const item of ['<script src="i18n.js" defer></script>', 'option value="en"', 'avatar-builder.html', 'function openMalAvatarBuilder(forSignup)', "a.type==='humanforge-3d'"]) {
  if (!frontend.includes(item)) throw new Error('Personalization/avatar requirement missing: ' + item);
}
if (!frontend.includes("openMalAvatarBuilder(true)") || !frontend.includes('malAttachPendingSignupAvatar') || !frontend.includes('malachite-pending-avatar:')) throw new Error('Signup 3D avatar flow is incomplete.');
const avatarBuilder = fs.readFileSync('avatar-builder.html', 'utf8');
if (!avatarBuilder.includes("textureSize:'512'") || !avatarBuilder.includes("type:'ready'") || !(avatarBuilder.includes('HumanCanvas') || avatarBuilder.includes('AvatarCanvas')) || !avatarBuilder.includes('createHumanEditor') || !avatarBuilder.includes('HumanForge') && !avatarBuilder.includes('humanforge@0.8.1') || !avatarBuilder.includes('malachite-avatar-builder')) {
  throw new Error('Realistic 3D avatar builder integration is incomplete.');
}
const avatarStart = avatarBuilder.indexOf('<script type="module">');
const avatarEnd = avatarBuilder.indexOf('</script>', avatarStart);
if (avatarStart < 0 || avatarEnd < 0 || avatarBuilder.indexOf('<script type="module">', avatarStart + 1) >= 0) throw new Error('3D avatar builder module is missing.');
const avatarTemp = path.join(os.tmpdir(), 'malachite-avatar-builder.mjs');
fs.writeFileSync(avatarTemp, avatarBuilder.slice(avatarStart + '<script type="module">'.length, avatarEnd));
const avatarCheck = spawnSync(process.execPath, ['--check', avatarTemp], { encoding: 'utf8' });
if (avatarCheck.status !== 0) { process.stderr.write(avatarCheck.stderr || avatarCheck.stdout); process.exit(avatarCheck.status || 1); }
for (const item of ['LANGS', "'Découvrir':'Discover'", 'window.malAvatarSvg', 'window.malSaveAvatar', 'MutationObserver']) {
  if (!i18n.includes(item)) throw new Error('Localization/avatar requirement missing: ' + item);
}

const calls = fs.readFileSync('calls.js', 'utf8');
const callsTemp = path.join(os.tmpdir(), 'malachite-calls.js');
fs.writeFileSync(callsTemp, calls);
const callsCheck = spawnSync(process.execPath, ['--check', callsTemp], { encoding: 'utf8' });
if (callsCheck.status !== 0) {
  process.stderr.write(callsCheck.stderr || callsCheck.stdout);
  process.exit(callsCheck.status || 1);
}
if (!calls.includes('performance.now()') ||
    !calls.includes("localStorage.removeItem('mal_photo_cache:'") ||
    calls.includes("localStorage.getItem('mal_photo_cache:'") ||
    calls.includes("localStorage.setItem('mal_photo_cache:'")) {
  throw new Error('Signed photo URLs must not persist in localStorage or depend on the device wall clock.');
}
if (frontend.includes('<script src="calls.js" defer></script>') || !frontend.includes('core.onload=function(){') || !frontend.includes('calls.src="./calls.js?v=20261227-unified-notification-activation-v2"')) throw new Error('Call client must load only after app-core has defined its functions.');
if (calls.includes('malNativeAudio(') ||
    calls.includes('malPrepareNativeCallAudio(') ||
    calls.includes('setAudioInputDevice(') ||
    !calls.includes("api.setAudioOutputDevice(target.label||'',target.deviceId)") &&
    !calls.includes("jitsiApi.setAudioOutputDevice(target.label||'',target.deviceId)")) {
  throw new Error('Web call audio routing must use output-device selection only and must not invoke the Android bridge or switch microphone inputs.');
}
if (calls.includes("me.email==='famousnadroj@gmail.com'") ||
    calls.includes('me.email==="famousnadroj@gmail.com"') ||
    !calls.includes("sb.rpc('malachite_ai_manager_is_admin')") ||
    !calls.includes('function stopPaymentRealtime()') ||
    !calls.includes('if(adminPaymentUserId&&(!next||next.id!==adminPaymentUserId))stopPaymentRealtime()')) {
  throw new Error('Admin payment realtime must use the database admin role and clear its subscription when the session identity changes.');
}
if (!calls.includes('var CALL_PROVIDER_ENABLED=false') ||
    !calls.includes('if(!CALL_PROVIDER_ENABLED)return false;') ||
    !calls.includes('if(!CALL_PROVIDER_ENABLED&&!(await refreshCallProviderStatus(true))){if(!me||me.id!==uid)return;alert(') ||
    !calls.includes("CALL_PROVIDER_ENABLED?'<option value=\"Appels\">") ||
    !calls.includes("if(offer.value==='Appels'&&!CALL_PROVIDER_ENABLED)") ||
    !calls.includes("s.src=scriptUrl") || !runtimeSource.includes("https://8x8.vc/'+appId+'/external_api.js") ||
    calls.includes("s.src='https://meet.jit.si/external_api.js'") ||
    calls.includes('onclick="call(&quot;audio&quot;)')) {
  throw new Error('Private JaaS calls must remain fail-closed and expose Pass Appels only when the authenticated provider is active.');
}
for (const item of [
  "2 $ / 30 jours",
  "0,40 $ / 30 jours",
  "Premium — 2 USD / 30 jours (tous les services payants inclus)",
  'id="malReceipt"',
  "malSubmitPayment({offer:offer.value,code:code,operator:network,file:proof.files[0]})",
]) {
  if (!calls.includes(item)) throw new Error('Secure calls/payment override requirement missing: ' + item);
}
if (calls.includes("Premium <span>3 $ / 30 jours</span>") ||
    calls.includes("Premium — 3 USD / 30 jours") ||
    calls.includes("sb.from('paiements').insert(payload)")) {
  throw new Error('Calls offer override must not show the old price or bypass the shared receipt workflow.');
}
if (!calls.includes("select('id,offre,statut,created_at,reviewed_at,admin_reason,operateur')") ||
    calls.includes('au plus tard sous 2 heures') ||
    calls.includes('réponse visée sous deux heures')) {
  throw new Error('Payment history must show the actual operator and must not promise an unverified review SLA.');
}
for (const item of ['malAcceptCall', 'malRejectCall', "executeCommand('toggleAudio')", "executeCommand('toggleVideo')", 'setAudioOutputDevice', 'startInbox', 'callFrame.setAttribute(\'allow\'', 'updateCallAudioStatus', 'startRingtone', "action:'notify'"]) {
  if (!calls.includes(item)) throw new Error('Call feature requirement missing: ' + item);
}
if (calls.includes('if(!online(targetProfile))')) throw new Error('Offline members must remain callable through the incoming-call push workflow.');

const manifest = JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8'));
if (manifest.start_url !== './' || manifest.scope !== './' || manifest.display !== 'standalone') {
  throw new Error('PWA manifest configuration is incomplete.');
}
if (!frontend.includes("createSignedUrls(paths,3600)") || !frontend.includes("profilePhotoSignedCache") || !frontend.includes("if(tab==='me')draw(true)")) {
  throw new Error('Own profile images must be signed in batches and rendered as soon as the profile is ready.');
}
if (!frontend.includes('fetchpriority="high"') || !frontend.includes('mal-own-cover-image')) {
  throw new Error('Own profile hero/avatar images must be prioritized for immediate display.');
}
const copilots = fs.readFileSync('malachite-copilots.js', 'utf8');
const copilotsTemp = path.join(os.tmpdir(), 'malachite-copilots.js');
fs.writeFileSync(copilotsTemp, copilots);
const copilotsCheck = spawnSync(process.execPath, ['--check', copilotsTemp], { encoding: 'utf8' });
if (copilotsCheck.status !== 0) { process.stderr.write(copilotsCheck.stderr || copilotsCheck.stdout); process.exit(copilotsCheck.status || 1); }
for (const item of ['malachite-copilots.js', 'Malachite Pulse', 'AutoCare', 'Malachite Command']) {
  if (!frontend.includes(item) && !copilots.includes(item)) throw new Error('Copilot module requirement missing: ' + item);
}
const serviceWorkerEarly = fs.readFileSync('sw.js', 'utf8');
if (!serviceWorkerEarly.includes('./malachite-copilots.js') || !serviceWorkerEarly.includes('malachite-static-v88')) {
  throw new Error('Copilot module must be included in the versioned PWA cache.');
}

if (!copilots.includes('mode simulation') || !copilots.includes('Finance, Guardian, Support, Intelligence et Creative')) {
  throw new Error('Malachite autonomous mission simulation must coordinate all copilot specialties.');
}

const aiManager = fs.readFileSync('malachite-ai.js', 'utf8');
if (!html.includes('malachite-ai.js?v=20261217-ai-manager-request-timeouts-v1') || !serviceWorkerEarly.includes('./malachite-ai.js?v=20261217-ai-manager-request-timeouts-v1')) throw new Error('AI Manager must use the versioned timeout-safe release asset.');
for (const required of ['function malAiInvoke(body, timeoutMs)', 'operationsBusy', 'reviewBusy', 'malAiInvoke({action:"dashboard"},12000)', 'malAiInvoke({action:"chat",message:message,history:conversation},45000)', 'malAiInvoke({action:"operations"},15000)', 'malAiInvoke({action:"review_task",task_id:Number(taskId),decision:decision},15000)']) if (!aiManager.includes(required)) throw new Error('AI Manager bounded request requirement missing: ' + required);
if (/await sb\.functions\.invoke/.test(aiManager)) throw new Error('AI Manager contains an unbounded Supabase function invocation.');
for (const item of ['malAiLoadDashboard', 'malAiInsights', 'malAiQuickPrompt', 'malachite-ai-manager', 'history.slice(-9,-1)']) {
  if (!aiManager.includes(item)) throw new Error('AI Manager dashboard capability missing: ' + item);
}
const adCreativeFunction = fs.readFileSync('supabase/functions/malachite-ad-creative/index.ts', 'utf8');
if (!adCreativeFunction.includes('advertising_generation_disabled') || !adCreativeFunction.includes('respond(410,')) {
  throw new Error('Retired advertising endpoint must reject requests with HTTP 410.');
}
const jaasTokenFunction = fs.readFileSync('supabase/functions/malachite-jaas-token/index.ts', 'utf8');
for (const item of [
  'function normalizeKeyId(appId: string, keyId: string)',
  'const prefix = appId + "/"',
  'import { inspectJaasPrivateKey, type JaaSPrivateKeyDiagnostics } from "../_shared/jaas-key-diagnostics.ts"',
  'const keySizeBits = (key.algorithm as RsaHashedKeyAlgorithm).modulusLength',
  'if (keySizeBits !== 4096) throw new Error',
  'const [eligibilityResult, profileResult] = await Promise.all([',
  'admin.rpc("call_session_token_eligible"',
  'admin.from("profiles").select("prenom")',
  'publicKeyFingerprint: keyDiagnostics.publicKeyFingerprint',
  'signJaasJwt(appId, normalizedKeyId, privateKey',
  'p_user_id: user.id',
]) {
  if (!jaasTokenFunction.includes(item)) throw new Error('JaaS token security check missing: ' + item);
}

const adminUi = fs.readFileSync('malachite-avatar-ui.js', 'utf8');
if (/\.from\(['"]profiles['"]\)\s*\.update/.test(adminUi) || !adminUi.includes("rpc('update_my_avatar'")) {
  throw new Error('Avatar writes must use the owner-scoped update_my_avatar RPC.');
}
if (adminUi.includes("malAdminPage==='campaigns'") || adminUi.includes("from('campagnes')") || adminUi.includes('📢 Publicité')) {
  throw new Error('Advertising management must not remain available in the admin UI.');
}
const notificationUi = fs.readFileSync('malachite-user-experience.js', 'utf8');
if (notificationUi.includes('value="promotion"') || notificationUi.includes("['promotion','Publicités']")) {
  throw new Error('Promotional announcement category must not be offered at launch.');
}
const adminPushFunction = fs.readFileSync('supabase/functions/malachite-admin-push/index.ts', 'utf8');
if (!adminPushFunction.includes('!supplied') || !adminPushFunction.includes('!expected') || !adminPushFunction.includes('supplied.length > 256')) {
  throw new Error('Internal push hook must fail closed for missing or oversized secrets.');
}
const performanceGuard = fs.readFileSync('malachite-performance.js', 'utf8');
if (!performanceGuard.includes('mal-low-power') || !performanceGuard.includes('navigator.deviceMemory') || !performanceGuard.includes('connection.saveData')) {
  throw new Error('Low-power devices must use the lightweight visual mode.');
}


if (!frontend.includes('async function resolveProfilePhotosBatch(profiles)') ||
    !frontend.includes('Signature groupée des photos de profil') ||
    !frontend.includes('Photo signing is non-critical') ||
    !frontend.includes('function malRefreshDiscoveryPhotos(uid)') ||
    !frontend.includes('Promise.resolve(othersPhotos).catch(function(error)') ||
    frontend.includes('await Promise.allSettled([othersPhotos])') ||
    !frontend.includes("if(tab==='home'||tab==='search')draw(true);")) {
  throw new Error('Discovery must render independently while grouped profile-photo signing continues in the background.');
}
if (frontend.includes("if(t==='me'&&mine&&me){var uid=me.id,target=mine;resolveProfilePhotos(target)") ||
    !frontend.includes("Les photos personnelles sont déjà résolues une seule fois par load()")) {
  throw new Error('Moi tab must not start a duplicate profile-photo signing request.');
}
const appCore = frontendScripts[0];
if (!appCore.includes('class="mal-chat-call-action"') ||
    !appCore.includes("(mutual&&!blockedCurrent?'':'disabled')") ||
    !callsSource.includes("window.call=function(mode){return startCall(mode||'audio')}")) {
  throw new Error('Conversation call buttons must use the secure call provider and stay disabled without a reciprocal match or when blocked.');
}

if (!appCore.includes('window.malEnableCallNotifications&&window.malEnableCallNotifications()')) throw new Error('Call alert opt-in must be available from the compact conversation menu.');
if (!appCore.includes("if(keepWarmCache){sub();return;}")) throw new Error('Warm profile cache must avoid repeat full profile reloads.');
if (!appCore.includes("if(tab!=='chat'){") || !appCore.includes('messageTask=malChatRequest(query,12000)')) throw new Error('Inbox polling must remain active with bounded waits even when Realtime reports SUBSCRIBED.');
if (!appCore.includes("scheduleBackgroundTask('poll',poll,120000)") || !appCore.includes("scheduleBackgroundTask('beat',beat,120000)")) throw new Error('Background polling must use reduced intervals.');
if (!performanceGuard.includes('html.mal-low-power *{animation:none!important')) throw new Error('Low-power devices must disable costly visual effects.');

const sw = fs.readFileSync('sw.js', 'utf8');
const swTemp = path.join(os.tmpdir(), 'malachite-sw.js');
fs.writeFileSync(swTemp, sw);
const swCheck = spawnSync(process.execPath, ['--check', swTemp], { encoding: 'utf8' });
if (swCheck.status !== 0) {
  process.stderr.write(swCheck.stderr || swCheck.stdout);
  process.exit(swCheck.status || 1);
}
if (!sw.includes('./malachite-ai.js') || !sw.includes('malachite-static-v62')) throw new Error('AI Manager module must be cached and static cache version bumped.');
const navStart = sw.indexOf('if (request.mode === "navigate") {');
const navEnd = sw.indexOf('const staticPaths', navStart);
const navSource = navStart >= 0 && navEnd > navStart ? sw.slice(navStart, navEnd) : '';
if (!navSource.includes('const isAppHome = url.pathname === scopePath || url.pathname === scopePath + "index.html";') ||
    !navSource.includes('if (!isAppHome)') ||
    !navSource.includes('const cached = await cache.match("./")') ||
    !navSource.includes('if (cached) return cached;') ||
    !navSource.includes('return cached || Response.error()') ||
    !sw.includes('Serve cached files immediately') ||
    !sw.includes('const cached = await cache.match(request)') ||
    !sw.includes('await cache.put(request, response.clone())')) {
  throw new Error('Navigation and static assets must use the verified release cache first and fetch only on cache misses.');
}
for (const asset of ['app-core.js','malachite-avatar-ui.js','malachite-chat-ui.js','malachite-avatar-helper.js','malachite-living-engine.js','malachite-premium-profiles.js']) if (!sw.includes(asset)) throw new Error('Deferred application asset missing from service-worker cache: '+asset);
const premiumProfileAsset = './malachite-premium-profiles.js?v=20261218-profile-viewer-async-photos-v2';
if (!fs.readFileSync('index.html', 'utf8').includes(premiumProfileAsset) || !sw.includes(premiumProfileAsset)) {
  throw new Error('Premium profile photo recovery must be cache-busted consistently in HTML and the service worker.');
}
if (!sw.includes('storage') || !sw.includes('Authorization')) throw new Error('Service worker must bypass Supabase private APIs.');
if (!frontend.includes("if(f.size>50*1024*1024){setChatUploadStatus('Vidéo trop lourde : 50 Mo maximum par vidéo.');clear();return}") || !frontend.includes('chunkSize:6*1024*1024') || !frontend.includes('async function uploadChatAsset')) throw new Error('Chat video upload must support 50 MB files through resumable TUS uploads.');
if (!frontend.includes("navigator.serviceWorker.addEventListener('controllerchange'") ||
    !frontend.includes("id='malSwUpdateNotice'") ||
    !frontend.includes("window.location.reload()")) {
  throw new Error('Existing PWA clients must be prompted to refresh after an app update.');
}

const migrations = fs.readdirSync('supabase/migrations')
  .filter((name) => name.endsWith('.sql'))
  .map((name) => fs.readFileSync(path.join('supabase/migrations', name), 'utf8'))
  .join('\n');
for (const item of [
  'private.admin_moderate_user',
  'public.moderate_user',
  'profile-photos',
  'private.is_blocked_with(new.a)',
  'count(distinct m.a)',
]) {
  if (!migrations.includes(item)) throw new Error('Database hardening migration missing: ' + item);
}

const moderationFunction = fs.readFileSync('supabase/functions/admin-user-moderation/index.ts', 'utf8');
for (const item of [
  'auth.getUser(token)',
  'auth.admin.updateUserById',
  'SUPABASE_SERVICE_ROLE_KEY',
  'moderate_user',
  'cannot_moderate_admin',
]) {
  if (!moderationFunction.includes(item)) throw new Error('Admin moderation security check missing: ' + item);
}
if (moderationFunction.includes('ADMIN_EMAIL')) throw new Error('Admin identity must come from the private database allow-list.');
if (!frontend.includes('function openConv(id){if(!id||!me)return;')) throw new Error('Conversation entry handler missing.');
if (!frontend.includes("persistMalView();draw(true);loadChat();timer=setInterval(function(){if(tab==='chat'&&open&&!document.hidden)loadChat()},15000)")) throw new Error('Conversation must render immediately and retain a hidden-aware 15-second sync fallback.');
if (!frontend.includes('if(firstLoad){\n    msgs=msgs.concat(fresh)')) throw new Error('Initial messages must render in the conversation.');
if (!frontend.includes('resolveMessagesMedia(priorityMedia).then(function()') || !frontend.includes('var deferredMedia=firstLoad?mediaRows.slice(0,-12):[]')) throw new Error('Recent chat media must be prioritized and older media resolved in the background.');
if (!frontend.includes("Promise.all([malChatRequest(sb.from('avis_match').select('ok')")) throw new Error('Conversation match checks must run concurrently with bounded waits.');
if (!frontend.includes("sb.channel('msgs-'+me.id)")) throw new Error('Per-user Realtime message updates must remain enabled.');
if (!frontend.includes('async function resolveMessagesMedia(rows)') || !frontend.includes("createSignedUrls(paths,3600)")) throw new Error('Chat media URLs must be resolved in batches.');
if (!frontend.includes("filter:'a=eq.'+me.id") || !frontend.includes("filter:'de=eq.'+me.id")) throw new Error('Realtime messages must be filtered to the signed-in user.');
if (!frontend.includes("preload=\"none\"")) throw new Error('Chat videos must not preload all media data.');
if (!frontend.includes('async function loadOlderMessages()')) throw new Error('Chat history must load older messages incrementally.');
if (!frontend.includes("scheduleBackgroundTask('poll',poll,120000)")) throw new Error('Background message polling must not overload the chat view.');
if (!frontend.includes("if(tab!=='chat'){\n   var query=sb.from('messages')") || !frontend.includes('messageTask=malChatRequest(query,12000)')) throw new Error('Inbox polling must use bounded message reads even when Realtime is subscribed.');
if (!frontend.includes("chatLoadBusyKeys[key]")) throw new Error('Opening another chat must not wait for a different conversation request.');
if (!frontend.includes("appendChatRows([temp])") || !frontend.includes("pendingNode.replaceWith(holder.firstElementChild)")) throw new Error('Sending text must not redraw and interrupt media playback.');
if (!frontend.includes("String(m.display_url).indexOf('blob:')===0")) throw new Error('Uploaded local media previews must still be replaced with private signed URLs.');
if (frontend.includes("sb.channel('msgs').on('postgres_changes'")) throw new Error('Unfiltered global message realtime subscriptions are forbidden.');
if (!frontend.includes("refreshTask=Promise.resolve(loadChat())") ||
    !frontend.includes("if(open)refreshTask=refreshTask.catch(function(error){console.warn('Chargement de la conversation impossible',error);if(tab==='chat')draw(true)})") ||
    !frontend.includes("if(tab==='chat'&&!document.hidden)loadChat()},20000)")) {
  throw new Error('Chat navigation must load messages, contain failed reads and retain a conditional fallback sync.');
}
if (!frontend.includes("id=\"chatSendError\"")) throw new Error('Message errors must update without rebuilding the conversation.');
const insertChatStart = frontend.indexOf('async function insertChatMessage');
const insertChatEnd = frontend.indexOf('async function snd()', insertChatStart);
if (insertChatStart < 0 || insertChatEnd < 0 || frontend.slice(insertChatStart, insertChatEnd).includes('draw(true)')) throw new Error('Sending a message must not rebuild the chat DOM.');
if (!frontend.includes("catch(error){if(localPreview)m.display_url=localPreview;throw error}")) throw new Error('Failed signing must not discard the local media preview.');
if (!frontend.includes('function receiptMarkup(m,pending)') || !frontend.includes('function markIncomingReceipts(rows,asRead)')) throw new Error('Message delivery and read receipt UI is missing.');
const bubbleStarts = [];
let bubbleSearch = 0;
while ((bubbleSearch = frontend.indexOf('function bub(m,i)', bubbleSearch)) !== -1) { bubbleStarts.push(bubbleSearch); bubbleSearch += 1; }
if (bubbleStarts.length < 2) throw new Error('Expected chat bubble implementations were not found.');
const activeBubble = frontend.slice(bubbleStarts[bubbleStarts.length - 1], frontend.indexOf('async function sendVideo', bubbleStarts[bubbleStarts.length - 1]));
if (!activeBubble.includes('receiptMarkup(m,pending)')) throw new Error('The active chat bubble renderer must display delivery/read indicators.');
if (!frontend.includes('body.mal-chat-mode .m .msg-status svg')) throw new Error('Message status icons must have visible chat-scoped styling.');
if (!frontend.includes('aria-label="Envoyé"') || !frontend.includes('aria-label="Reçu"') || !frontend.includes('aria-label="Lu"') || !frontend.includes('aria-label="En attente d’envoi"')) throw new Error('All four message status states must be accessible.');
if (!frontend.includes("table:'message_receipts'") || !frontend.includes('function handleReceiptEvent(payload)')) throw new Error('Realtime message receipt updates are missing.');
if (!frontend.includes("markIncomingReceipts(incoming,document.visibilityState==='visible')")) throw new Error('Opening a conversation must record delivery and read state.');
if (!frontend.includes("msg-status read") || !frontend.includes("aria-label=\"Lu\"")) throw new Error('Read receipts must be visibly distinct from delivered receipts.');
if (!migrations.includes('message_receipts') || !migrations.includes('recipient marks read') || !migrations.includes('revoke all on public.message_receipts')) throw new Error('Secure message receipt migrations are missing.');
if (!migrations.includes('avatar=case when p_profile ?') || !migrations.includes('profile_private,avatar')) throw new Error('Profile avatar persistence migration is missing.');
if (frontend.includes('Ajoute une photo de profil avant d’enregistrer.')) throw new Error('Profile creation must allow a saved avatar instead of requiring a photo.');
if (!frontend.includes('cache.expiresAt=now+3500000')) throw new Error('Signed media URL cache must refresh its expiry after renewal.');
if (!frontend.includes("Signature des médias de la conversation ('+bucket+')")) throw new Error('Media URL resolution must isolate failures by storage bucket.');
if (!sw.match(/malachite-static-v[0-9]+/) || !sw.includes('./calls.js') || !sw.includes('./malachite-performance.js')) throw new Error('Service worker must cache a versioned app shell including the call client.');
if (!frontend.includes("status==='SUBSCRIBED'")) throw new Error('Realtime recovery must immediately resync the active conversation after reconnect.');
if (!frontend.includes("timer=setInterval(function(){if(tab==='chat'&&!document.hidden)loadChat()},20000)")) throw new Error('Fallback chat sync must pause while hidden and remain active after a Realtime subscription.');
if (!frontend.includes("sb.channel('malachite-online-v1'")) throw new Error('Realtime online presence channel is missing.');
if (!frontend.includes('function refreshPresenceUI()') || !frontend.includes('function trackPresence()')) throw new Error('Online presence synchronization is missing.');
if (!frontend.includes("on('broadcast',{event:'typing'}")) throw new Error('Realtime typing indicators are missing.');
if (!frontend.includes('oninput="setTyping()"') || !frontend.includes('class="chat-typing"')) throw new Error('Typing indicator UI and composer hook are missing.');
if (!frontend.includes('class="conv-avatar" onclick="event.stopPropagation();viewProf')) throw new Error('Conversation avatar must open the immersive member profile.');
if (!frontend.includes('async function viewProf(id,startIndex)') || !frontend.includes("window.malOpenProfile=async function(id,startIndex)") || !frontend.includes("layer.className='mal-profile-viewer'")) throw new Error('Immersive profile viewer must remain available.');
if (!frontend.includes('href="https://famousnadroj-sys.github.io/malachite/match-preview/"') || !frontend.includes('Ouvrir la prévisualisation Match')) throw new Error('Founder dashboard must open the isolated GitHub Pages Match preview.');
const previewHtmlSource = fs.readFileSync('index.html', 'utf8');
const vercelConfig = fs.readFileSync('vercel.json', 'utf8');
const productionAppSource = fs.readFileSync('app-core.js', 'utf8');
const pagesWorkflowSource = fs.readFileSync('.github/workflows/deploy-production.yml', 'utf8');
if (!productionAppSource.includes("location.pathname.startsWith('/malachite/match-preview/')") || !pagesWorkflowSource.includes('MALACHITE · ENVIRONNEMENT DE TEST') || !pagesWorkflowSource.includes('noindex,nofollow')) throw new Error('The GitHub Pages Match preview must select staging only on its isolated path, be visibly marked and remain noindex.');
const deployedSmokeSource = fs.readFileSync('scripts/smoke-deployed-site.mjs', 'utf8');
if (!deployedSmokeSource.includes('match-preview/index.html') || !deployedSmokeSource.includes('MALACHITE · ENVIRONNEMENT DE TEST') || !deployedSmokeSource.includes('if (localSmoke)')) throw new Error('Live deployment smoke checks must verify the isolated GitHub Pages preview separately from production.');

const appCoreSource = fs.readFileSync('app-core.js', 'utf8');
const navRender = appCoreSource.slice(appCoreSource.indexOf('function malRenderNavigation()'), appCoreSource.indexOf('var MAL_VIEW_STATE_KEY'));
const navDraw = appCoreSource.slice(appCoreSource.indexOf('function draw(keep)'), appCoreSource.indexOf('function go('));
if (!navRender.includes("data-k") ||
    !navRender.includes("var same=Array.from(nav.querySelectorAll('button[data-k]'))") ||
    !navRender.includes("if(!same){") ||
    !html.includes('id="malachite-navigation-quiet-v3"') ||
    !html.includes("nav#nav,nav#nav *{animation:none!important;transition:none!important;transform:none!important") ||
    !appCoreSource.includes("window.addEventListener('click',malActivateNavigation,true)") ||
    !appCoreSource.includes("node.matches('nav#nav button[data-k]')") ||
    !appCoreSource.includes("window.__malStableNavigationBound") ||
    appCoreSource.includes("button.addEventListener('touchend',malActivateNavigation") ||
    appCoreSource.includes("button.addEventListener('pointerup',malActivateNavigation") ||
    !navRender.includes("malBindStableNavigation();") ||
    navRender.includes('onclick="goTab(') ||
    (navRender.includes("disabled") && !navRender.includes("malAdminPending")) ||
    navDraw.indexOf("malRenderNavigation();") < 0 ||
    navDraw.indexOf("malRenderNavigation();") > navDraw.indexOf("var malPageFn=") ||
    !appCoreSource.includes("malStartupNav(){return ''}")) {
  throw new Error('Navigation must use one persistent delegated click listener, render before page content, respect the restored tab, and keep startup placeholders hidden.');
}
const searchDraw = navDraw.slice(navDraw.indexOf("if(me&&tab=='search'){"), navDraw.indexOf("if(me&&tab==='chat'&&!open)"));
if (!searchDraw.includes("if(pageChanged)fqr();res()") ||
    !searchDraw.includes("malSearchMode==='members'") ||
    !searchDraw.includes("malBusinessEnsureDirectory") ||
    searchDraw.includes("if(me&&tab=='search'){fqr();res()}")) {
  throw new Error('Member search filters must rebuild only when the search page mounts, while Business directory and inbox modes remain independently mounted.');
}
const navigationGo = appCoreSource.slice(appCoreSource.indexOf('function go('), appCoreSource.indexOf('sb.auth.onAuthStateChange'));
if (appCoreSource.includes('malNavigationRenderHold') ||
    appCoreSource.includes('malNavigationReleaseTimer') ||
    !navigationGo.includes("var coalesceRender=['home','search','me','match','rdv','adm'].indexOf(t)>=0;") ||
    !navigationGo.includes('if(coalesceRender)draw(true);') ||
    !navigationGo.includes('if(tab===t&&generation===malNavigationGeneration)draw(true);') ||
    !appCoreSource.includes('Opening a conversation marks every currently synchronized incoming message as read,') ||
    !appCoreSource.includes('includeLatest(allMsgs);') ||
    !appCoreSource.includes('m.a===me.id&&m.de!==me.id') ||
    !appCoreSource.includes('m.a===me.id&&m.de==o') ||
    !appCoreSource.includes('var failedTab=tab;') ||
    !appCoreSource.includes('Cette interface a rencontré une erreur pendant son affichage.')) {
  throw new Error('Navigation must render immediately without a timed hold, unread message badges must use recipient-scoped server timestamps, and every tab must fail gracefully if its renderer throws.');
}
if (!previewHtmlSource.includes('malachite-navigation-polish-v176') ||
    !previewHtmlSource.includes('background:linear-gradient(125deg,#a91249 0%,#d81b60 54%,#ff6b9d 100%)!important') ||
    !previewHtmlSource.includes('body:not(.mal-chat-mode)>header .tag2{display:none!important}') ||
    !previewHtmlSource.includes('nav#nav button.on::before')) {
  throw new Error('Mobile header must keep the Malachite wordmark visible and navigation must show a clear active indicator.');
}
if (!appCoreSource.includes("malAdminAuthorized=malAdminLastConfirmedFor===uid") ||
    !appCoreSource.includes("malAdminLastConfirmedFor!==me.id")) {
  throw new Error('Transient admin verification failures must not erase a previously confirmed role.');
}

if (appCoreSource.includes("['founder','📊','Projet']")) throw new Error('Stale Projet navigation entry must not be exposed.');
if (appCoreSource.includes("tab='founder';malFounderLandingDone=true;")) throw new Error('Retired Projet dashboard must not be the admin landing page.');
if (appCoreSource.includes("ADM='famousnadroj@gmail.com'") || appCoreSource.includes('me.email===ADM') || appCoreSource.includes('me.email!==ADM') || appCoreSource.includes('me.email==ADM')) throw new Error('Admin UI must not use a client-side email allow-list.');
if (!appCoreSource.includes("sb.rpc('malachite_ai_manager_is_admin')") || !appCoreSource.includes('malAdminAuthorized')) throw new Error('Admin UI must derive access from the database authorization RPC.');

if (frontend.includes('Aucun changement Match n’a été appliqué à la base de production') || frontend.includes('Code préparé, pas encore publié')) throw new Error('Founder dashboard must not claim Match is absent from production.');
if (!frontend.includes('Agent IA · état vérifié') || !frontend.includes('Worker automatique actif') || !frontend.includes('Aucune alerte ouverte') || !frontend.includes('ne lit ni les messages privés ni les préférences privées')) throw new Error('Founder dashboard must expose verified AI operations and privacy boundaries.');
const privateProfileMigration = fs.readFileSync('supabase/migrations/20261124140129_enforce_private_profile_public_projection.sql', 'utf8').toLowerCase();
for (const item of ['new.profile_private', 'new.age := null', 'new.bio := null', "new.interets := '{}'::text[]", "new.prompts := '[]'::jsonb", 'new.derniere_vue := null', 'new.photos := new.photos[1:1]', 'create trigger enforce_private_profile_public_projection']) {
 if (!privateProfileMigration.includes(item)) throw new Error('Private profile public projection guard missing: ' + item);
}

if (!frontend.includes('Backend Match présent en production') || !frontend.includes('Accès JaaS authentifié côté serveur') || !frontend.includes('Durée des appels corrigée') || !frontend.includes('À confirmer sur deux téléphones') || !frontend.includes('restauration réellement testée')) throw new Error('Founder dashboard must expose the verified production state and remaining launch blockers.');

console.log('Malachite frontend, PWA, private media, SQL policy and Admin security checks passed.');


// Malachite launch/payment guardrails (static checks; not a live payment test).
for (const item of [
  "Premium — 2 USD / 30 jours",
  "Boost — 0,40 USD / 30 jours",
  "operateur:data.operator",
  "Paiements temporairement désactivés",
  "Ne transfère aucun argent.",
]) {
  if (!frontend.includes(item)) throw new Error('Launch payment requirement missing: ' + item);
}
for (const retiredValue of ["+243 993 315 532","+243993315532","+243 848 775 992","+243848775992"]) {
  if (frontend.includes(retiredValue)) throw new Error('Retired payment destination is still present in frontend source: ' + retiredValue);
}
if (!frontend.includes("var payload={offre:data.offer,code:data.code,operateur:data.operator,receipt_path:receipt.path}") ||
    !frontend.includes("sb.from('paiements').insert(payload)")) {
  throw new Error('Payment submission must preserve offer, reference, operator and private receipt path.');
}
if (!frontend.includes("function aiManagerPreview()") || !frontend.includes("moteur IA Malachite existant") || !frontend.includes("actions sensibles restent sous ton contrôle")) {
  throw new Error('AI copilots must describe the existing engine and preserve human approval for sensitive actions.');
}
if (frontend.includes("Premium — 3 $")) {
  throw new Error('Legacy Premium price of 3 USD remains anywhere in the frontend.');
}
if (!frontend.includes("Premium — 2 USD / 30 jours")) {
  throw new Error('The active Premium price must be 2 USD per 30 days.');
}

const paymentMigration = fs.readFileSync('supabase/migrations/20261120130000_restrict_payment_review_rpc.sql', 'utf8');
for (const item of [
  'revoke all on function public.traiter_paiement(bigint, boolean) from public, anon',
  'revoke all on function public.traiter_paiement(bigint, boolean, text) from public, anon',
  'grant execute on function public.traiter_paiement(bigint, boolean, text) to authenticated',
  'payment_review_rpc_must_not_be_executable_by_anon',
]) {
  if (!paymentMigration.toLowerCase().includes(item.toLowerCase())) {
    throw new Error('Payment RPC privilege guard missing: ' + item);
  }
}
if (!frontend.includes('maxlength="100" autocomplete="off" placeholder="Référence exacte reçue après transfert"') ||
    !frontend.includes('c.length<4||c.length>100')) {
  throw new Error('Payment reference length must match the database RLS policy (4–100 characters).');
}
if (frontend.includes('maxlength="120" placeholder="Référence de transaction"')) {
  throw new Error('Payment reference input exceeds the database limit.');
}

const receiptMigration = fs.readFileSync('supabase/migrations/20261120140000_private_payment_receipts.sql', 'utf8');
for (const item of [
  "values ('payment-receipts', 'payment-receipts', false, 5242880",
  "private.is_admin()",
  "paiements_operator_reference_uidx",
]) {
  if (!receiptMigration.toLowerCase().includes(item.toLowerCase())) {
    throw new Error('Private payment receipt storage control missing: ' + item);
  }
}
const receiptPolicyMigration = fs.readFileSync('supabase/migrations/20261120170000_enforce_payment_receipt_policy.sql', 'utf8');
for (const item of [
  "receipt_path is not null",
  "operateur in ('airtel','orange')",
  "mutual match",
  "o.bucket_id = 'payment-receipts'",
  "o.name = paiements.receipt_path",
  "(storage.foldername(o.name))[1] = (select auth.uid())::text",
]) {
  if (!receiptPolicyMigration.toLowerCase().includes(item.toLowerCase())) {
    throw new Error('Private payment receipt enforcement missing: ' + item);
  }
}
for (const item of [
  "async function malUploadPaymentReceipt(file)",
  "sb.storage.from('payment-receipts').upload",
  "createSignedUrl(x.receipt_path,300)",
  "id=\"malReceipt\"",
  "receipt_path:receipt.path",
]) {
  if (!frontend.includes(item)) throw new Error('Payment receipt workflow missing: ' + item);
}

if (!frontend.includes("remove([receipt.path])")) {
  throw new Error('Failed payment inserts must clean up unlinked private receipt files.');
}


for (const item of ['malachite-campaigns.js', 'malachite-ad-studio.js', 'campagnes', 'SPONSORISÉ']) {
  if (frontend.includes(item)) throw new Error('Retired advertising source must not be loaded by the public site: ' + item);
}
const latestPaymentAdmin = frontend.slice(frontend.lastIndexOf('function admin0(){'), frontend.indexOf('function malShowLegal', frontend.lastIndexOf('function admin0(){')));
if (!latestPaymentAdmin.includes('Confirmer reçu') || latestPaymentAdmin.includes('trtBatch()') || latestPaymentAdmin.includes('Valider ce lot')) {
  throw new Error('Payment review must remain individual and simple.');
}

const performanceModule = fs.readFileSync('malachite-performance.js', 'utf8');
const performanceTemp = path.join(os.tmpdir(), 'malachite-performance.js');
fs.writeFileSync(performanceTemp, performanceModule);
const performanceCheck = spawnSync(process.execPath, ['--check', performanceTemp], { encoding: 'utf8' });
if (performanceCheck.status !== 0) { process.stderr.write(performanceCheck.stderr || performanceCheck.stdout); process.exit(performanceCheck.status || 1); }
for (const item of ['malachite-performance.js', 'img.loading', 'img.decoding']) {
  if (!performanceModule.includes(item) && !frontend.includes(item)) throw new Error('Mobile performance requirement missing: ' + item);
}
if (!sw.includes('./malachite-performance.js') || !sw.includes('./malachite-founder-finance.js?v=20261217-ai-notification-finance-timeouts-v1') || !sw.includes('malachite-static-v88')) {
  throw new Error('Performance and finance modules must be included in the updated PWA cache.');
}

const aiManagerModule = fs.readFileSync('malachite-ai.js', 'utf8');
const aiTemp = path.join(os.tmpdir(), 'malachite-ai-manager.js');
fs.writeFileSync(aiTemp, aiManagerModule);
const aiCheck = spawnSync(process.execPath, ['--check', aiTemp], { encoding: 'utf8' });
if (aiCheck.status !== 0) { process.stderr.write(aiCheck.stderr || aiCheck.stdout); process.exit(aiCheck.status || 1); }
for (const item of ['malAiLoadOperations', 'action:"operations"', 'Historique des paiements', 'Signalements', 'Comptes suspendus', 'Blocages entre membres', 'Avis et commentaires', 'Demandes de support']) {
  if (!aiManagerModule.includes(item)) throw new Error('AI Manager operations center requirement missing: ' + item);
}
const aiFunction = fs.readFileSync('supabase/functions/malachite-ai-manager/index.ts', 'utf8');
for (const item of ['getOperations', 'body.action === "operations"', 'action === "analyze_payment_receipt"', 'receipt_ocr_disabled_pending_privacy_review', '"avis_site"', '"blocages"', '"demandes_support"', 'malachite_ai_manager_is_admin']) {
  if (!aiFunction.includes(item)) throw new Error('AI Manager secure operations endpoint missing: ' + item);
}
if (aiFunction.includes('from("messages")') || aiFunction.includes('from("prives")')) {
  throw new Error('AI Manager must never query private conversations or private contact records.');
}
if (!sw.includes('malachite-static-v62')) throw new Error('AI Manager operations release must bump the static cache version.');

const receiptUiGuard = fs.readFileSync('malachite-avatar-ui.js', 'utf8');
if (receiptUiGuard.includes('malAiAnalyzePayment') ||
    receiptUiGuard.includes('malAiAutoAnalyzePayments') ||
    !aiFunction.includes('receipt_ocr_disabled_pending_privacy_review') ||
    aiFunction.includes('analyzePaymentReceipt') ||
    aiFunction.includes('imageToBase64') ||
    aiFunction.includes('storage.from("payment-receipts").download')) {
  throw new Error('Payment receipt OCR must remain disabled by default until the external AI data transfer is approved.');
}
const aiWorker = fs.readFileSync('supabase/functions/malachite-ai-worker/index.ts', 'utf8');
if (!aiWorker.includes('CONFIGURED_MODEL.startsWith("gemini-2.5-") ? "gemini-3.5-flash-lite"') || !aiWorker.includes('(CONFIGURED_MODEL || "gemini-3.5-flash-lite")')) {
  throw new Error('AI worker must use the verified Gemini model fallback.');
}

const privilegeMigration = fs.readFileSync('supabase/migrations/20261120223753_revoke_authenticated_table_bypass_privileges.sql', 'utf8').toLowerCase();
for (const item of ['revoke truncate, references, trigger on all tables in schema public from authenticated', 'alter default privileges for role postgres in schema public', 'revoke all on tables from anon', 'revoke all on sequences from anon']) {
  if (!privilegeMigration.includes(item)) throw new Error('Database table privilege hardening missing: ' + item);
}

const blockedCallsMigration = fs.readFileSync('supabase/migrations/20261120224036_prevent_calls_between_blocked_members.sql', 'utf8').toLowerCase();
for (const item of ['private.is_blocked_with(p_callee_id)', "raise exception 'call_blocked'", 'not private.is_blocked_with(call_sessions.callee_id)']) {
  if (!blockedCallsMigration.includes(item)) throw new Error('Blocked-member call protection missing: ' + item);
}

const memberExperience = fs.readFileSync('malachite-user-experience.js', 'utf8');

const appSettingsMigration = fs.readFileSync('supabase/migrations/20261214112745_malachite_user_app_settings_sync.sql', 'utf8').toLowerCase();
for (const item of ['get_my_app_settings', 'update_my_app_settings', 'auth.uid()', 'security invoker', 'revoke all on function', 'grant execute on function']) {
  if (!appSettingsMigration.includes(item)) throw new Error('Secure account settings migration requirement missing: ' + item);
}
const appSettingsRpcHardening = fs.readFileSync('supabase/migrations/20261216131600_secure_owner_app_settings_rpc.sql', 'utf8').toLowerCase();
for (const item of ['alter function public.update_my_app_settings(jsonb) security definer', "set search_path = ''", 'auth.uid()', 'revoke all on function public.update_my_app_settings(jsonb) from public, anon', 'grant execute on function public.update_my_app_settings(jsonb) to authenticated, service_role']) {
  if (!appSettingsRpcHardening.includes(item)) throw new Error('Owner-scoped app settings RPC must execute with narrowly scoped definer rights: ' + item);
}
for (const item of ['function persistAppSettings()', 'function loadRemoteAppSettings()', 'update_my_app_settings', 'get_my_app_settings', 'malSettingsSyncStatus', 'data_saver', 'reduced_effects']) {
  if (!memberExperience.includes(item)) throw new Error('Account-synced settings UI requirement missing: ' + item);
}

if (!appCore.includes('function malSyncNavigationState()') ||
    !appCore.includes("button.setAttribute('aria-pressed',active?'true':'false')") ||
    !appCore.includes('malSyncNavigationState();')) {
  throw new Error('Bottom navigation must synchronously preserve active-tab state and accessible pressed state.');
}
if (!memberExperience.includes('button.parentNode !== header') ||
    !memberExperience.includes("window.addEventListener('pageshow', function () { if (currentUser()) ensureBell(); });") ||
    !html.includes('malachite-navigation-icon-state-v1')) {
  throw new Error('Settings icon must be restored in the live header and navigation SVGs must remain visible with a clear active state.');
}

if (!html.includes('malachite-user-experience.js?v=20261227-unified-notification-activation-v7') ||
    !sw.includes('./malachite-user-experience.js?v=20261227-unified-notification-activation-v7') ||
    !sw.includes('malachite-static-v474')) {
  throw new Error('Account-synced settings must ship under the current PWA cache version.');
}

if (!appCore.includes('class="mal-chat-more"') ||
    !appCore.includes('mal-chat-details') ||
    !appCore.includes('chatDetailsOpen') ||
    !appCore.includes('chatCameraInput') ||
    !appCore.includes('chatImageInput') ||
    !appCore.includes('chatVideoInput') ||
    !appCore.includes('chatDocumentInput') ||
    !appCore.includes('recStart()')) {
  throw new Error('Conversation must keep message actions, a compact overflow menu, media attachments and voice recording.');
}
if (!memberExperience.includes('body.mal-chat-mode>nav#nav{display:none!important}') ||
    !memberExperience.includes('position:fixed!important;top:var(--mal-chat-top,0px)!important') ||
    !memberExperience.includes('send.chat-composer') ||
    !memberExperience.includes('setProperty(\'--mal-chat-vh\'')) {
  throw new Error('Mobile conversation must use the full viewport and keep its composer above the keyboard.');
}
if (callsSource.includes('class="mal-call-entry"') || !callsSource.includes('window.call=function(mode)')) {
  throw new Error('Call controls must not duplicate a large Match panel and must remain connected to the secure call provider.');
}

if (!html.includes('./malachite-user-experience.js?v=20261227-unified-notification-activation-v7') ||
    !sw.includes('./malachite-user-experience.js?v=20261227-unified-notification-activation-v7')) {
  throw new Error('The mobile header layout fix must be loaded and cached under its current asset version.');
}
if (!memberExperience.includes("display:flex!important;align-items:center!important;justify-content:space-between!important") ||
    !memberExperience.includes("position:static!important;left:auto!important;right:auto!important;top:auto!important;transform:none!important") ||
    !memberExperience.includes("body:not(.mal-chat-mode)>header .tag2{display:none!important}") ||
    memberExperience.includes("padding-right:112px!important") ||
    memberExperience.includes("right:62px!important")) {
  throw new Error('Mobile header must use a normal flex row with non-overlapping refresh and notification controls.');
}
const memberExperienceTemp = path.join(os.tmpdir(), 'malachite-user-experience.js');
fs.writeFileSync(memberExperienceTemp, memberExperience);
const memberExperienceCheck = spawnSync(process.execPath, ['--check', memberExperienceTemp], { encoding: 'utf8' });
if (memberExperienceCheck.status !== 0) { process.stderr.write(memberExperienceCheck.stderr || memberExperienceCheck.stdout); process.exit(memberExperienceCheck.status || 1); }
for (const item of ['malAnnounceUserNotification', 'publish_user_announcement', 'malSetOfferPage', 'visualViewport', 'related_message_id']) {
  if (!memberExperience.includes(item)) throw new Error('Member experience requirement missing: ' + item);
}
if (!frontend.includes('malachite-user-experience.js') || !sw.includes('./malachite-user-experience.js')) {
  throw new Error('Member experience module must be loaded and cached by the PWA.');
}
const inboxMigration = fs.readFileSync('supabase/migrations/20261121105751_user_notification_inbox.sql', 'utf8');
for (const item of ['message_received', 'publish_user_announcement', 'private.notify_new_member_message', 'related_message_id']) {
  if (!inboxMigration.includes(item)) throw new Error('Durable notification migration requirement missing: ' + item);
}

const legacyNoticeMigration = fs.readFileSync('supabase/migrations/20261121110009_persist_app_toast_notifications.sql', 'utf8');
for (const item of ['create_my_notification', 'announcement_key', 'auth.uid()', 'grant execute']) {
  if (!legacyNoticeMigration.includes(item)) throw new Error('Persisted in-app notice RPC requirement missing: ' + item);
}

const notificationHardening = fs.readFileSync('supabase/migrations/20261121110106_harden_notification_rpc_and_indexes.sql', 'utf8').toLowerCase();
for (const item of ['security invoker', 'private.publish_user_announcement', 'private.create_my_notification', 'user_notifications_related_message_idx', 'user_notifications_related_user_idx']) {
  if (!notificationHardening.includes(item)) throw new Error('Notification RPC hardening requirement missing: ' + item);
}

const notificationActionsMigration = fs.readFileSync('supabase/migrations/20261121112030_notification_action_targets_and_indexes.sql', 'utf8').toLowerCase();
for (const item of ['action_type', 'action_id', 'private.create_my_notification', 'security definer', 'user_notifications_user_created_idx']) {
  if (!notificationActionsMigration.includes(item)) throw new Error('Notification action-target migration requirement missing: ' + item);
}
for (const item of ['openLinkedMessage', 'back-to-site', 'p_related_user_id', 'Capture du SMS de confirmation de paiement', 'loadedAt']) {
  if (!memberExperience.includes(item) && !frontend.includes(item)) throw new Error('Notification navigation or performance requirement missing: ' + item);
}

const uniqueActionRpcMigration = fs.readFileSync('supabase/migrations/20261121112701_use_unique_action_notification_rpc.sql', 'utf8').toLowerCase();
for (const item of ['drop function if exists public.create_my_notification', 'create_my_action_notification', 'security invoker']) {
  if (!uniqueActionRpcMigration.includes(item)) throw new Error('Unique notification RPC migration requirement missing: ' + item);
}
if (!memberExperience.includes("rpc('create_my_action_notification'")) throw new Error('Member notification action RPC must use its unique endpoint name.');


// MALACHITE WORLD was intentionally removed; no obsolete prototype files are required by this site build.
console.log('Legacy MALACHITE WORLD checks skipped: feature is not part of the current product.');

// Founder finance UI must require the server-verified admin state before rendering,
// loading finance data, or triggering the founder dashboard.
const founderFinance = fs.readFileSync('malachite-founder-finance.js', 'utf8');
if ((founderFinance.match(/!window\.malAdminAuthorized/g) || []).length < 2 ||
    !founderFinance.includes('window.malAdminAuthorized && window.tab === "founder"')) {
  throw new Error('Founder finance UI must be gated by the server-verified admin authorization state.');
}
const adminRpcMigrationPath = fs.existsSync('supabase/migrations/20261120210922_harden_malachite_ai_admin_rpc.sql')
  ? 'supabase/migrations/20261120210922_harden_malachite_ai_admin_rpc.sql'
  : 'supabase/migrations/202611200002_harden_malachite_ai_admin_rpc.sql';
const adminRpcMigration = fs.readFileSync(adminRpcMigrationPath, 'utf8');
if (!adminRpcMigration.includes('security invoker') ||
    !adminRpcMigration.includes('private.is_admin()') ||
    !adminRpcMigration.includes('revoke all on function public.malachite_ai_manager_is_admin() from public, anon') ||
    !adminRpcMigration.includes('grant execute on function public.malachite_ai_manager_is_admin() to authenticated')) {
  throw new Error('Admin authorization RPC must remain invoker-scoped and unavailable to anon/public.');
}

// The refresh handler must reject an unauthenticated/non-admin UI state before
// making the finance RPC. Keep the check ahead of any request to avoid leaking
// even response metadata through the client.
const financeRefreshStart = founderFinance.indexOf('window.malFounderFinanceRefresh = async function ()');
const financeRefreshEnd = founderFinance.indexOf('    };', financeRefreshStart);
const financeRefreshSource = financeRefreshStart >= 0 && financeRefreshEnd > financeRefreshStart
  ? founderFinance.slice(financeRefreshStart, financeRefreshEnd)
  : '';
const financeAdminGuard = financeRefreshSource.indexOf('!window.malAdminAuthorized');
const financeRpcCall = financeRefreshSource.indexOf('window.sb.rpc("founder_business_overview"');
if (financeAdminGuard < 0 || financeRpcCall < 0 || financeAdminGuard > financeRpcCall) {
  throw new Error('Finance refresh must verify the admin UI state before invoking the finance RPC.');
}

const approvedLaunchFooter = 'Les seules offres payantes prévues au lancement sont Premium, Boost et Pass Appels. Les conditions et tarifs seront communiqués avant leur activation.';
const legacyLaunchFooter = 'Les offres payantes disponibles au lancement sont Premium, Boost et Pass Appels.';
if (!html.includes(approvedLaunchFooter) || html.includes(legacyLaunchFooter)) {
  throw new Error('Public launch pricing copy must use the approved, non-promissory wording.');
}

const mobileNavigationStyle = html.slice(html.indexOf('<style id="mal-mobile-nav-scroll">'), html.indexOf('</style>', html.indexOf('<style id="mal-mobile-nav-scroll">')) + 8);
if (!mobileNavigationStyle.includes('@media(max-width:600px){#nav{justify-content:flex-start;overflow-x:auto') ||
    !mobileNavigationStyle.includes('scrollbar-width:none') ||
    !mobileNavigationStyle.includes('#nav button{flex:0 0 64px;min-width:64px}}') ||
    !mobileNavigationStyle.includes('touch-action:pan-x') ||
    !mobileNavigationStyle.includes('overscroll-behavior-x:contain')) {
  throw new Error('Mobile navigation must scroll horizontally on small screens with stable touch targets and controlled overscroll.');
}

const productionDeployWorkflow = fs.readFileSync('.github/workflows/deploy-production.yml', 'utf8');
const productionTriggerHeader = productionDeployWorkflow.slice(0, productionDeployWorkflow.indexOf('permissions:'));
if (productionTriggerHeader.includes('preview/malachite-match-staging-clean') ||
    !productionTriggerHeader.includes('workflow_dispatch:')) {
  throw new Error('Production Pages must publish automatically only from main and retain manual dispatch.');
}
const previewDeployWorkflow = fs.readFileSync('.github/workflows/deploy-public-test.yml', 'utf8');
const expectedPreviewBannerInjection = String.raw`re.subn(r"(<body\b[^>]*>)", lambda match: match.group(1) + banner`;
if (!previewDeployWorkflow.includes(expectedPreviewBannerInjection)) {
  throw new Error('Isolated preview banner must match the body tag using a word boundary and preserve the matched tag.');
}


const updateServiceWorker = fs.readFileSync('sw.js', 'utf8');
const installHandlerStart = updateServiceWorker.indexOf('self.addEventListener("install"');
const installHandlerEnd = updateServiceWorker.indexOf('self.addEventListener("message"', installHandlerStart);
const installHandler = installHandlerStart >= 0 && installHandlerEnd > installHandlerStart
  ? updateServiceWorker.slice(installHandlerStart, installHandlerEnd)
  : '';
if (!installHandler || !installHandler.includes('fetchRequiredAsset(path)') ||
    !updateServiceWorker.includes('Required app-shell asset failed') ||
    !installHandler.includes('await Promise.all(downloaded.map') ||
    installHandler.includes('skipWaiting') ||
    !updateServiceWorker.includes('event.data.type === "SKIP_WAITING"') ||
    !updateServiceWorker.includes('if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting()') ||
    updateServiceWorker.includes('client.navigate(client.url)')) {
  throw new Error('PWA update must retry and cache the complete critical shell, activate only after the critical shell is cached, and avoid forced navigation.');
}
const currentCacheMatch = updateServiceWorker.match(/const CACHE = ["']malachite-static-v(\d+)["']/);
const currentCacheMarker = currentCacheMatch ? `malachite-static-v${currentCacheMatch[1]}` : '';
if (!currentCacheMatch || Number(currentCacheMatch[1]) < 359 ||
    !/const CACHE = ["']malachite-static-v(?!v?318")[0-9]+["']/.test(updateServiceWorker)) {
  throw new Error('Service worker must declare an advanced static cache version for this release.');
}
if (!updateServiceWorker.includes('malachite-stories.css?v=20261225-discover-photo-autoplay-v2') || !updateServiceWorker.includes('malachite-stories.js?v=20261223-story-composer-v6')) {
  throw new Error('Stories CSS and JavaScript must be included in the PWA shell.');
}
const refinementStylesheet = fs.readFileSync('malachite-refinement.css', 'utf8');
if (!refinementStylesheet.includes('.mal-discover-photo-strip') ||
    !refinementStylesheet.includes('overflow-x:auto') ||
    !refinementStylesheet.includes('scroll-snap-type:x')) {
  throw new Error('The original Discover illustration gallery must scroll horizontally without changing profile-card layout.');
}

const refinementUrl = './malachite-refinement.css?v=20261227-six-tab-nav-v33';
const refinementLayer = refinementStylesheet.slice(refinementStylesheet.indexOf('/* MALACHITE v24 — complete product-surface refinement'));
if (!html.includes(refinementUrl) ||
    !updateServiceWorker.includes(refinementUrl) ||
    updateServiceWorker.split(refinementUrl).length - 1 !== 2 ||
    !refinementLayer.includes('body:not(.mal-chat-mode):not(.mal-chat-inbox-mode)>header') ||
    !refinementLayer.includes('main#v .card') ||
    refinementLayer.includes('body.mal-chat-mode main#v .card') || refinementLayer.includes('body.mal-chat-inbox-mode main#v .card') ||
    Number(currentCacheMatch?.[1] || 0) < 365) {
  throw new Error('Professional v25 styling must be versioned across both PWA shells, refine the complete product surfaces, and advance the static cache.');
}

const updateClient = fs.readFileSync('app-core.js', 'utf8');
for (const marker of ['malSwUpdateNotice','reg.waiting.postMessage({type:\'SKIP_WAITING\'})','navigator.serviceWorker.addEventListener(\'controllerchange\'','function schedulePeriodicUpdateCheck()','data.type!==\'MAL_UPDATE_PROGRESS\'','Mise à jour terminée · redémarrage…']) {
  if (!updateClient.includes(marker)) throw new Error('Reliable update prompt missing: ' + marker);
}
if (!html.includes('malachite-update-notice-v2') || !html.includes('#malSwUpdateNotice button')) {
  throw new Error('The update prompt must have accessible, responsive styling.');
}

const visualPolish = html.slice(html.indexOf('<style id="malachite-visual-polish-v1">'), html.indexOf('</style>', html.indexOf('<style id="malachite-visual-polish-v1">')) + 8);
for (const selector of ['body:not(.mal-chat-mode)>header',' #malUserMenuTrigger',' .mal-discover-card:hover',' nav#nav','@media(max-width:430px)','prefers-reduced-motion:reduce']) {
  if (!visualPolish.includes(selector.trim())) throw new Error('Responsive visual polish is missing: ' + selector);
}

const appShellStart = serviceWorker.indexOf('const APP_SHELL = [');
const appShellEnd = serviceWorker.indexOf('];', appShellStart);
const appShellSource = appShellStart >= 0 && appShellEnd > appShellStart ? serviceWorker.slice(appShellStart, appShellEnd) : '';
if (!appShellSource.includes('"./malachite-share.js"') ||
    !appShellSource.includes('"./malachite-founder-finance.js?v=20261217-ai-notification-finance-timeouts-v1"')) {
  throw new Error('First-party share and founder finance entry scripts must be included in the versioned app shell cache.');
}
const headMarkup = html.slice(0, html.indexOf('</head>'));
if (!headMarkup.includes('rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces') ||
    !headMarkup.includes('media="print" onload="this.media=\'all\'"') ||
    headMarkup.includes('rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Fraunces')) {
  throw new Error('Optional Google Fonts must remain non-render-blocking with the system-font fallback.');
}
if (!currentCacheMarker || !serviceWorker.includes(currentCacheMarker)) {
  throw new Error('App-shell cache version must advance when its contents change.');
}

const supabaseLinkTags = headMarkup.match(/<link\b[^>]*>/g) || [];
const performanceSource = fs.readFileSync('malachite-performance.js', 'utf8');
if (!html.includes('<script src="malachite-performance.js" defer>') ||
    !performanceSource.includes('img.decoding = "async"') ||
    !performanceSource.includes('img.loading = img.getAttribute("fetchpriority") === "high" ? "eager" : "lazy"') ||
    !performanceSource.includes("var pending = new Set()") ||
    !performanceSource.includes("requestAnimationFrame(flush)") ||
    !performanceSource.includes('new MutationObserver')) {
  throw new Error('Mobile performance guard must remain deferred and apply async decoding/lazy loading to dynamic images.');
}
const supabasePreload = headMarkup.split('<link').filter((tag) =>
  tag.includes('rel="preload"') &&
  tag.includes('as="script"') &&
  tag.includes('href="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js"')
);
if (supabasePreload.length !== 1 ||
    !supabasePreload[0].includes('crossorigin="anonymous"') ||
    !supabasePreload[0].includes('fetchpriority="high"')) {
  throw new Error('Supabase startup SDK must have exactly one high-priority, CORS-compatible preload.');
}
const supabaseLoaderStart = html.indexOf('<script id="malachite-dependency-loader">');
const supabaseLoaderEnd = html.indexOf('</script>', supabaseLoaderStart);
const supabaseLoader = supabaseLoaderStart >= 0 && supabaseLoaderEnd > supabaseLoaderStart ? html.slice(supabaseLoaderStart, supabaseLoaderEnd) : '';
if (!supabaseLoader.includes('script.crossOrigin="anonymous"') ||
    !supabaseLoader.includes('script.fetchPriority="high"') ||
    !supabaseLoader.includes('https://unpkg.com/@supabase/supabase-js@2.120.1/dist/umd/supabase.js')) {
  throw new Error('Supabase SDK loader must reuse the preload request and preserve its CDN fallback.');
}
if (!supabaseLoader.includes('window.setTimeout(failed,16000') ||
    !supabaseLoader.includes('if(script.parentNode)script.parentNode.removeChild(script)') ||
    !supabaseLoader.includes('cdns.forEach(function(url)') ||
    !supabaseLoader.includes('var pending=cdns.length,settled=false,scripts=[];') ||
    !headMarkup.includes('href="https://unpkg.com"')) {
  throw new Error('Mobile startup fallback must race CDNs in parallel, use bounded timeouts, and release failed script nodes.');
}


const profileSource = fs.readFileSync('app-core.js', 'utf8');
const batchStart = profileSource.indexOf('async function resolveProfilePhotosBatch(profiles){');
const batchEnd = profileSource.indexOf('function messageMediaLocation', batchStart);
const batchResolver = batchStart >= 0 && batchEnd > batchStart ? profileSource.slice(batchStart, batchEnd) : '';
const fullStart = profileSource.indexOf('async function resolveProfilePhotos(p){');
const fullResolver = fullStart >= 0 && batchStart > fullStart ? profileSource.slice(fullStart, batchStart) : '';
if (!batchResolver.includes('if(index!==0||!raw)return;') ||
    !batchResolver.includes('job.profile._photoGalleryResolved=false;') ||
    !fullResolver.includes('p._photoGalleryResolved=true;') ||
    (!profileSource.includes('if(!p._photoGalleryResolved){') || !profileSource.includes('var photoTask=resolveProfilePhotos(p);') || !profileSource.includes('Promise.race([photoTask,new Promise(function(resolve){window.setTimeout(resolve,2500)})])'))) {
  throw new Error('Discovery must sign only each member primary photo; the full gallery must load only when a profile is opened.');
}

const fastRefreshSource = fs.readFileSync('app-core.js', 'utf8');
const fastRefreshWorker = fs.readFileSync('sw.js', 'utf8');
if (!fastRefreshSource.includes('function malRecoverInitialSession(session)') || !fastRefreshSource.includes("if(e==='INITIAL_SESSION'){if(malStartupPending)malRecoverInitialSession(s);return;}") || !fastRefreshSource.includes('window.setTimeout(function(){\n  if(!isCurrentInitialSession())return;\n  if(!me){mode=\'landing\';draw();return}') || !fastRefreshSource.includes('Defer rendering and all Supabase queries until this callback has returned')) throw new Error('Supabase INITIAL_SESSION recovery must release the auth lock before rendering or starting Supabase queries.');
if (!fastRefreshSource.includes('malachite:fast-home:v2') ||
    !fastRefreshSource.includes('malFastHomePending') ||
    !fastRefreshSource.includes('malStartupNav()') ||
    !fastRefreshSource.includes('Actualisation rapide') || !fastRefreshSource.includes('malUpdateProgressBegin') || !fastRefreshSource.includes('malUpdateProgressComplete')) {
  throw new Error('PWA refresh must restore the public discovery view and navigation before data refresh.');
}
if (!fastRefreshWorker.includes('EXTERNAL_SHELL') ||
    !fastRefreshWorker.includes('supabase-js@2.120.1/dist/umd/supabase.js') ||
    !fastRefreshWorker.includes(currentCacheMarker) || !fastRefreshWorker.includes('image: data.image || undefined')) {
  throw new Error('PWA must cache the Supabase SDK and use a new static cache version.');
}
const installShellStart = fastRefreshWorker.indexOf('const INSTALL_SHELL = [');
const installShellEnd = fastRefreshWorker.indexOf('];', installShellStart);
const installShellSource = installShellStart >= 0 && installShellEnd > installShellStart ? fastRefreshWorker.slice(installShellStart, installShellEnd) : '';
if (!installShellSource.includes('"./app-core.js?v=20261227-staging-safety-hardening-v6"') ||
    installShellSource.includes('"./app-core.js?v=20261214-original-experience-v194"')) {
  throw new Error('Fresh PWA installations must precache the same app-core asset as the current HTML shell.');
}

if (!fastRefreshSource.includes('function malUpdateProgressUI(') || !fastRefreshSource.includes('var malUpdateState=null;') || fastRefreshSource.includes('MAL_UPDATE_PROGRESS_KEY') || !fastRefreshSource.includes("data.type!=='MAL_UPDATE_PROGRESS'") || !fastRefreshSource.includes("data.type==='MAL_UPDATE_FAILED'") || /malUpdateProgress(?:Step|Complete)\((?:45|58|68|76)|malUpdateProgressComplete\('Session vérifiée/.test(fastRefreshSource)) throw new Error('Update progress must be isolated from session restoration and driven by service-worker download events.');
const moreMenuSource = appCoreSource.slice(appCoreSource.indexOf('function malToggleMoreMenu()'), appCoreSource.indexOf('function malHandleMoreMenuClick'));
if (!appCoreSource.includes('function malHasAdminHint(uid)') ||
    !appCoreSource.includes('malSetAdminHint(uid,allowed);') ||
    !moreMenuSource.includes("if(tab!=='business'&&(malAdminAuthorized||malHasAdminHint(me&&me.id)))routes.push(['adm','Administration générale'") ||
    !appCoreSource.includes("if(!allowed&&(tab==='adm'||tab==='founder'))tab='home';") ||
    appCoreSource.includes("if(!malAdminAuthorized&&(tab==='adm'||tab==='founder'))tab='home';")) {
  throw new Error('Admin must remain owner-authorized, stay out of the Business workspace menu, and disappear after an explicit server denial.');
}
if (!fastRefreshSource.includes("window.addEventListener('click',malActivateNavigation,true)") ||
    !fastRefreshSource.includes("node.matches('nav#nav button[data-k]')") ||
    !fastRefreshSource.includes("window.__malStableNavigationBound") ||
    !fastRefreshSource.includes('malBindStableNavigation();') ||
    fastRefreshSource.includes('function malBindNavigationButton(button)') ||
    fastRefreshSource.includes('Array.from(nav.querySelectorAll(\'button[data-k]\')).forEach(malBindNavigationButton)') ||
    fastRefreshSource.includes("document.addEventListener('touchend',malActivateNavigation") ||
    fastRefreshSource.includes("document.addEventListener('pointerup',malActivateNavigation")) {
  throw new Error('Mobile navigation must use one persistent delegated listener rather than per-render button handlers.');
}
const firstStartupRender = fastRefreshSource.indexOf('window.requestAnimationFrame(function(){window.setTimeout(function(){try{draw(true)}');
if (firstStartupRender < 0 || /malUpdateProgress(?:Step|Complete)\((?:45|58|68|76)|malUpdateProgressComplete\('Session vérifiée/.test(fastRefreshSource)) throw new Error('Session restoration must not write to the independent service-worker update progress indicator.');
if (!fastRefreshSource.includes("profileListStatus='loading'") || !fastRefreshSource.includes("profileListStatus='error'") || !fastRefreshSource.includes("profileListStatus==='ready'?Math.min(o.length,6):'—'") || !fastRefreshSource.includes('membres visibles') || !fastRefreshSource.includes('profileCards')) throw new Error('Discovery must distinguish loading, unavailable, and genuinely empty profile results instead of displaying a false zero.');
if (!fastRefreshSource.includes("loadedUid===uid&&profileListStatus==='ready'&&Date.now()-profilesLoadedAt<300000") || !fastRefreshSource.includes('await load(true)') || fastRefreshSource.includes('loadedUid===uid&&profs.length') || fastRefreshSource.includes('loadedUid===me.id&&profs.length') || fastRefreshSource.includes('loadedUid===next.id&&profs.length')) throw new Error('A successful empty discovery result must remain warm-cached normally while foreground resume forces a fresh profile read.');
if (!fastRefreshSource.includes('var discoveryListPromise=') || !fastRefreshSource.includes('var privateDataPromise=') || !fastRefreshSource.includes("var selfProfilePromise=retryProfileQuery(function(){return sb.from('profiles').select(profileColumns).eq('id',uid).maybeSingle()},5500)") || !fastRefreshSource.includes('self=await selfProfilePromise') || !fastRefreshSource.includes('Découverte momentanément indisponible. Ton profil personnel reste accessible.') || !fastRefreshSource.includes('Lecture du profil personnel impossible')) throw new Error('The personal profile must load independently when discovery requests fail, and discovery errors must not block the Moi tab.');
if (!fastRefreshSource.includes('privatePhotosChanged') || !fastRefreshSource.includes('Actualisation des photos privées du profil') || !fastRefreshSource.includes('var currentPhotos=Array.isArray(p.photos)?p.photos:[]') || !fastRefreshSource.includes('photos.some(function(photo,index){return photo!==currentPhotos[index]}')) throw new Error('Late private-profile photo metadata must invalidate stale signed URLs and prevent older photo requests from overwriting the current gallery.');
if (!fastRefreshSource.includes('catch(profileSetupError)') || !fastRefreshSource.includes('Impossible de finaliser ton profil pour le moment')) throw new Error('Signup profile provisioning failures must be caught and surfaced instead of leaving account setup unhandled.');
if (!fastRefreshSource.includes("console.warn('Création initiale du profil Malachite non confirmée',err);\n  throw err;")) throw new Error('Signup profile creation failures must propagate to the account setup recovery state after upload cleanup.');
if (!fastRefreshSource.includes('Promise.allSettled([') || !fastRefreshSource.includes('function malRefreshDiscoveryPhotos(uid)') || !fastRefreshSource.includes('Promise.resolve(othersPhotos).catch(function(error)') || fastRefreshSource.includes('await Promise.allSettled([othersPhotos])') || !fastRefreshSource.includes('Promise.allSettled([loadAns(),loadMatchData()])') || fastRefreshSource.includes('matchResult=await Promise.allSettled')) throw new Error('Secondary data must remain failure-isolated, photos must not block discovery, and Match requests must remain lazy-loaded only when its tab opens.');
if (!callsSource.includes('watchAcceptedCall(callState);await joinJitsi(callState)') || !callsSource.includes('startCallStatusPolling') || !callsSource.includes('finally{if(me&&me.id===uid&&callState&&callState.id===id)startCallStatusPolling(id)}')) throw new Error('Incoming calls must join without waiting for Realtime and retain a polling fallback.');
if (!fastRefreshWorker.includes('"./app-core.js?v=20261227-staging-safety-hardening-v6"')) {
  throw new Error('The fast-refresh app core must be precached under the current runtime asset URL.');
}

const profileSessionTests = spawnSync(process.execPath, ['--test', 'scripts/profile-session-lifecycle.test.mjs'], { encoding: 'utf8' });
if (profileSessionTests.status !== 0) {
  process.stderr.write(profileSessionTests.stdout || '');
  process.stderr.write(profileSessionTests.stderr || '');
  throw new Error('Profile session lifecycle regression tests failed.');
}
process.stdout.write(profileSessionTests.stdout || '');

const chatMediaSessionTests = spawnSync(process.execPath, ['--test', 'scripts/chat-media-session.test.mjs'], { encoding: 'utf8' });
if (chatMediaSessionTests.status !== 0) {
  process.stderr.write(chatMediaSessionTests.stdout || '');
  process.stderr.write(chatMediaSessionTests.stderr || '');
  throw new Error('Chat media session regression tests failed.');
}
process.stdout.write(chatMediaSessionTests.stdout || '');

const accountSwitchPollTests = spawnSync(process.execPath, ['--test', 'scripts/account-switch-poll.test.mjs'], { encoding: 'utf8' });
if (accountSwitchPollTests.status !== 0) {
  process.stderr.write(accountSwitchPollTests.stdout || '');
  process.stderr.write(accountSwitchPollTests.stderr || '');
  throw new Error('Account-switch background polling regression tests failed.');
}
process.stdout.write(accountSwitchPollTests.stdout || '');

const navigationTests = spawnSync(process.execPath, ['--test', 'scripts/navigation-direct-binding.test.mjs'], { encoding: 'utf8' });
if (navigationTests.status !== 0) {
  process.stderr.write(navigationTests.stdout || '');
  process.stderr.write(navigationTests.stderr || '');
  throw new Error('Direct navigation unit tests failed.');
}
process.stdout.write(navigationTests.stdout || '');

const callsSessionTests = spawnSync(process.execPath, ['--test', 'scripts/calls-session-lifecycle.test.mjs'], { encoding: 'utf8' });
if (callsSessionTests.status !== 0) {
  process.stderr.write(callsSessionTests.stdout || '');
  process.stderr.write(callsSessionTests.stderr || '');
  throw new Error('Call session lifecycle regression tests failed.');
}
process.stdout.write(callsSessionTests.stdout || '');

const callRuntimeTests = spawnSync(process.execPath, ['--test', 'scripts/call-runtime.test.mjs'], { encoding: 'utf8' });
if (callRuntimeTests.status !== 0) {
  process.stderr.write(callRuntimeTests.stdout || '');
  process.stderr.write(callRuntimeTests.stderr || '');
  throw new Error('Call runtime unit tests failed.');
}
process.stdout.write(callRuntimeTests.stdout || '');
const jaasEdgeTests = spawnSync(process.execPath, ['--test', 'scripts/jaas-edge-security.test.mjs'], { encoding: 'utf8' });
if (jaasEdgeTests.status !== 0) {
  process.stderr.write(jaasEdgeTests.stdout || '');
  process.stderr.write(jaasEdgeTests.stderr || '');
  throw new Error('JaaS Edge Function security regression tests failed.');
}
process.stdout.write(jaasEdgeTests.stdout || '');


const authLockTests = spawnSync(process.execPath, ['--test', 'scripts/auth-lock-deferral.test.mjs'], { encoding: 'utf8' });
if (authLockTests.status !== 0) {
  process.stderr.write(authLockTests.stdout || '');
  process.stderr.write(authLockTests.stderr || '');
  throw new Error('Supabase auth-lock deferral regression tests failed.');
}
process.stdout.write(authLockTests.stdout || '');

const usernameLoginTests = spawnSync(process.execPath, ['--test', 'scripts/username-login-security.test.mjs'], { encoding: 'utf8' });
if (usernameLoginTests.status !== 0) {
  process.stderr.write(usernameLoginTests.stdout || '');
  process.stderr.write(usernameLoginTests.stderr || '');
  throw new Error('Username login security regression tests failed.');
}
process.stdout.write(usernameLoginTests.stdout || '');


const offersStart = callsSource.indexOf('window.offres=function(){');
const offersEnd = callsSource.indexOf("\n };", offersStart);
const offersSource = offersStart >= 0 && offersEnd > offersStart ? callsSource.slice(offersStart, offersEnd) : '';
if (!offersSource.includes('class="mal-offer-price"') || !offersSource.includes('class="mal-offer-price-value"') || !offersSource.includes('#c62828') || !offersSource.includes('mal-offer-card.mal-premium-card')) throw new Error('Offer prices must use the refined red price treatment and retain a distinct Premium card.');
if (!offersSource.includes('var paymentsEnabled=window.MAL_PAYMENTS_ENABLED===true;') ||
    !offersSource.includes("2 $ / 30 jours") ||
    !offersSource.includes("0,40 $ / 30 jours") ||
    !offersSource.includes("1 $ / 7 jours") ||
    !offersSource.includes("0,75 $") ||
    !offersSource.includes("0,30 $") ||
    !offersSource.includes("3 $") ||
    !offersSource.includes('Les paiements et nouvelles souscriptions sont actuellement désactivés.') ||
    !offersSource.includes('Ne transfère aucun argent.')) {
  throw new Error('Approved offer prices and durations must remain visible while payment intake stays disabled.');
}


const offerUxSource = fs.readFileSync('malachite-user-experience.js', 'utf8');
if (!offerUxSource.includes('var appSettingsRevision = 0;') ||
    !offerUxSource.includes('appSettingsRevision++;') ||
    !offerUxSource.includes('var revisionAtStart = appSettingsRevision;') ||
    !offerUxSource.includes('if (appSettingsRevision !== revisionAtStart) return;') ||
    !offerUxSource.includes('var appSettingsLoadingUserId = null;') ||
    !offerUxSource.includes('var appSettingsQueuedUserId = null;') ||
    !offerUxSource.includes('window.setTimeout(loadRemoteAppSettings, 0)') ||
    !offerUxSource.includes('activeUser.id === user.id) {\n        persistAppSettings();')) {
  throw new Error('Account settings hydration must preserve local edits and reload preferences after an account switch.');
}
const globalPriceSource = fs.readFileSync('app-core.js', 'utf8');
if (!offerUxSource.includes('var paymentsEnabled = window.MAL_PAYMENTS_ENABLED === true;') ||
    !offerUxSource.includes("paymentsEnabled ? '2 USD / 30 jours' : 'Souscription suspendue'") ||
    !offerUxSource.includes("paymentsEnabled ? '0,40 USD / 30 jours' : 'Indisponible temporairement'") ||
    !offerUxSource.includes("if (Number(page) === 3 && window.MAL_PAYMENTS_ENABLED !== true) page = 2;") ||
    !offerUxSource.includes('Paiements temporairement suspendus') ||
    !globalPriceSource.includes("var PRIX={'Premium':'Indisponible temporairement','Boost':'Indisponible temporairement'};") ||
    globalPriceSource.includes("var PRIX={'Premium':'2 $','Boost':'0,50 $'};")) {
  throw new Error('The active offer wizard and global price labels must not expose purchase prices or checkout while payment intake is disabled.');
}


const receiptOcrSource = fs.readFileSync('supabase/functions/malachite-ai-manager/index.ts', 'utf8');
const adminPaymentUiSource = fs.readFileSync('malachite-avatar-ui.js', 'utf8');
if (!receiptOcrSource.includes('receipt_ocr_disabled_pending_privacy_review') ||
    !receiptOcrSource.includes('if (action === "analyze_payment_receipt")') ||
    receiptOcrSource.includes('analyzePaymentReceipt') ||
    receiptOcrSource.includes('imageToBase64') ||
    receiptOcrSource.includes('storage.from("payment-receipts").download') ||
    adminPaymentUiSource.includes('malAiAutoAnalyzePayments') ||
    adminPaymentUiSource.includes('malAiAnalyzePayment')) {
  throw new Error('Payment receipt OCR and receipt-image transfer to Gemini must remain removed until legal approval.');
}

if (!html.includes('malachite-avatar-ui.js?v=20261223-approved-offers-v2') ||
    !sw.includes('./malachite-avatar-ui.js?v=20261223-approved-offers-v2') ||
    !sw.includes(currentCacheMarker)) {
  throw new Error('Receipt OCR privacy UI and service worker cache versions must stay aligned.');
}

const paymentConfigSource = fs.readFileSync('app-core.js', 'utf8');
if (!paymentConfigSource.includes("window.MAL_PAYMENTS_ENABLED===true?malRequestResult(sb.from('config').select('cle,valeur').in('cle',['airtel','orange']),8000,'Chargement de la configuration'):Promise.resolve({data:[],error:null})")) {
  throw new Error('Payment destination numbers must not be fetched while payment intake is disabled.');
}

if (!callsSource.includes("else{incoming=null;callAcceptStartedAt=0;callFirstAudioRtpLogged=false;closeUI()}")) {
  throw new Error('Failed incoming-call acceptance must clear stale startup timing state.');
}
if (!callsSource.includes("function warmJaasTokenFunction()") ||
    !callsSource.includes("body:{action:'status'}") ||
    !callsSource.includes("JAAS_PUBLIC_APP_ID=result.data.app_id;jaasEdgeWarmAt=Date.now();") ||
    !callsSource.includes("jaas-edge-prewarmed") ||
    !callsSource.includes("requestDurationMs") ||
    !callsSource.includes("loadDurationMs") ||
    !callsSource.includes("first-audio-rtp")) {
  throw new Error('JaaS edge warmup and call startup latency diagnostics are required.');
}


const livingEngine = fs.readFileSync('malachite-living-engine.js', 'utf8');
if (!livingEngine.includes('ml-stability-overrides') ||
    !livingEngine.includes('html{scroll-behavior:auto!important}') ||
    !livingEngine.includes('body.mal-chat-mode #ml-mascot') ||
    livingEngine.includes('new MutationObserver') ||
    livingEngine.includes('new IntersectionObserver') ||
    livingEngine.includes('classList.add("ml-reveal")') ||
    livingEngine.includes('popHearts') ||
    livingEngine.includes('id: "ml-sparkles"') || livingEngine.includes('class: "ml-spark"')) {
  throw new Error('The living interface must keep its helper optional and static, avoid content-hiding observers, and disable decorative motion that causes visual instability.');
}


const stableAppCore = fs.readFileSync('app-core.js', 'utf8');
const stableUx = fs.readFileSync('malachite-user-experience.js', 'utf8');
if (stableAppCore.includes('setInterval(cupidPass') ||
    stableAppCore.includes('function cupidPass()') ||
    stableAppCore.includes("b.id='bgfx'") ||
    stableAppCore.includes("h.className='mh'") ||
    stableAppCore.includes('function hearts(){for(var i=0;i<18') ||
    stableAppCore.includes("scrollIntoView({behavior:'smooth'") ||
    stableUx.includes("scrollIntoView({ behavior: 'smooth'")) {
  throw new Error('Avoid recurring decorative DOM particles, click ripples, floating hearts and forced smooth scrolling that can cause visual movement on mobile.');
}


const founderFinanceSource = fs.readFileSync('malachite-founder-finance.js', 'utf8');
if (!founderFinanceSource.includes('malachite:founder-dashboard-ready') ||
    !founderFinanceSource.includes('tryInstallFinanceDashboard') ||
    founderFinanceSource.includes('setInterval') ||
    !stableAppCore.includes('malachite:founder-dashboard-ready')) {
  throw new Error('Founder finance setup must wait for the core-ready event instead of polling every 250 ms on every visit.');
}


const navigationRecoverySource = fs.readFileSync('app-core.js', 'utf8');
const navigationRecoveryStart = navigationRecoverySource.indexOf('function go(t,forceRefresh){');
const navigationRecoveryEnd = navigationRecoverySource.indexOf("sb.auth.onAuthStateChange(function(e,s){", navigationRecoveryStart);
const navigationRecoveryBlock = navigationRecoverySource.slice(navigationRecoveryStart, navigationRecoveryEnd);
if (navigationRecoveryStart < 0 || navigationRecoveryEnd <= navigationRecoveryStart ||
    navigationRecoverySource.includes('malNavigationReleaseTimer') ||
    navigationRecoverySource.includes('malNavigationRenderHold') ||
    !navigationRecoveryBlock.includes('if(coalesceRender)draw(true);') ||
    !navigationRecoveryBlock.includes('if(tab===t&&generation===malNavigationGeneration)draw(true);') ||
    !navigationRecoveryBlock.includes('Chargement de la rubrique Malachite interrompu')) {
  throw new Error('A slow secondary request must never hold MALACHITE navigation; the active tab must render immediately and refresh when its own data settles.');
}
if (!navigationRecoverySource.includes('profileQuery.abortSignal(AbortSignal.timeout(8000))') ||
    !navigationRecoverySource.includes('Promise.race([photoTask,new Promise(function(resolve){window.setTimeout(resolve,2500)})])') ||
    !navigationRecoverySource.includes('Ce profil est momentanément indisponible. Vérifie ta connexion puis réessaie.')) {
  throw new Error('Profile viewing must have bounded database/photo loading and a recoverable fallback.');
}


const profileRetrySource = fs.readFileSync('app-core.js', 'utf8');
if (!profileRetrySource.includes('async function retryProfileQuery(makeQuery,timeoutMs)') ||
    !profileRetrySource.includes('for(var attempt=0;attempt<2;attempt++)') ||
    !profileRetrySource.includes('Promise.race([Promise.resolve(query),timeoutPromise])') ||
    !profileRetrySource.includes("reject(new Error('Lecture Supabase interrompue après '+timeout+' ms.'))") ||
    !profileRetrySource.includes('if(controller)controller.abort();') ||
    !profileRetrySource.includes('Lecture du profil impossible après une nouvelle tentative.')) {
  throw new Error('Transient profile and private-data reads must retry once with bounded per-attempt timeouts.');
}


const privateProfileErrorSource = fs.readFileSync('app-core.js', 'utf8');
if (!privateProfileErrorSource.includes("if(result&&result.error){msg='Certaines informations privées sont momentanément indisponibles.';privLoadFailed=true;console.warn('Lecture des informations privées différée impossible',result.error);if(tab==='me')draw(true);return}")) {
  throw new Error('A private profile read failure must be shown on the current Moi screen without requiring a manual refresh.');
}


const foregroundRecoverySource = fs.readFileSync('app-core.js', 'utf8');
if (!foregroundRecoverySource.includes('loadSeq++;malProfileLoadPromise=null;malProfileLoadUid=null;') ||
    !foregroundRecoverySource.includes('return task.finally(function(){if(malProfileLoadPromise===task)') ||
    !foregroundRecoverySource.includes('subOn=false;msgRealtimeReady=false;\n  restartPresence();sub();startBackgroundTaskTimers();') ||
    !foregroundRecoverySource.includes('await load(true);') ||
    !foregroundRecoverySource.includes("window.addEventListener('pageshow',function(e){malResumeSession();") ||
    !foregroundRecoverySource.includes("window.addEventListener('focus',function(){malResumeSession()})") ||
    !foregroundRecoverySource.includes("window.addEventListener('online',function(){malResumeSession()})")) {
  throw new Error('Foreground resume must refresh the session/profile and rebuild stale realtime connections after mobile tab suspension.');
}


const chatUiRuntimeGuard = fs.readFileSync('malachite-chat-ui.js', 'utf8');
if (chatUiRuntimeGuard.includes('IC.centre=')) {
  throw new Error('Chat UI must not execute an assignment to the undefined IC global.');
}

const chatUiRuntimeKey = './malachite-chat-ui.js?v=20261219-chat-ui-runtime-fix-v2';
if (!fs.readFileSync('index.html', 'utf8').includes(chatUiRuntimeKey) ||
    !fs.readFileSync('sw.js', 'utf8').includes(chatUiRuntimeKey)) {
  throw new Error('The chat UI runtime fix must be cache-busted consistently in HTML and the service worker.');
}

const firstInstallProgressSource = fs.readFileSync('app-core.js', 'utf8');
if (!firstInstallProgressSource.includes('function malShouldShowUpdateProgress()') ||
    !firstInstallProgressSource.includes("data.type!=='MAL_UPDATE_PROGRESS'||!malShouldShowUpdateProgress()")) throw new Error('First-install update progress must be gated by an active controller.');
if (!firstInstallProgressSource.includes('function malAvatarForStorage(avatar)') ||
    !firstInstallProgressSource.includes("if(key!=='imageUrl')clean[key]=avatar[key]") ||
    !firstInstallProgressSource.includes('avatar:avatarForSave')) throw new Error('Avatar persistence must exclude temporary signed imageUrl values.');
if (!html.includes('window.setTimeout(domReadyNow,6000)') ||
    !dependencyLoader.includes('document.addEventListener("DOMContentLoaded",domReadyNow,{once:true})')) throw new Error('Dependency loader must wait for deferred modules and retain its 6-second failsafe.');


const monetizationClient = fs.readFileSync('malachite-monetization.js', 'utf8');
const monetizationMigration = fs.readFileSync('supabase/migrations/20261226123000_malachite_monetization_analytics.sql', 'utf8');
const monetizationHardening = fs.readFileSync('supabase/migrations/20261226124500_revoke_anon_malachite_founder_monetization_rpc.sql', 'utf8');
const monetizationWorker = fs.readFileSync('sw.js', 'utf8');
if (!html.includes('malachite-monetization.js') ||
    !monetizationWorker.includes('malachite-monetization.js') ||
    !monetizationClient.includes('IntersectionObserver') ||
    !monetizationClient.includes('intersectionRatio>=0.5') ||
    !monetizationClient.includes('CONTENU SPONSORISÉ') ||
    !monetizationClient.includes('founder_monetization_overview') ||
    !monetizationClient.includes('founder_create_sponsored_campaign') ||
    !monetizationClient.includes('founder_set_sponsored_campaign_status') ||
    !monetizationClient.includes('window.malAdminAuthorized')) {
  throw new Error('Sponsored placements must load in the app shell, count only visible impressions, and keep founder controls gated.');
}
if (!monetizationMigration.includes('alter table public.malachite_ad_events enable row level security') ||
    !monetizationMigration.includes('revoke all on public.malachite_ad_events from anon, authenticated') ||
    !monetizationMigration.includes('if (select auth.uid()) is null or not private.is_admin()') ||
    !monetizationMigration.includes("values (trim(p_titre),trim(p_description),'',trim(p_lien),'brouillon'") ||
    !monetizationHardening.includes('from anon')) {
  throw new Error('Monetization data must be private, campaign creation must default to draft, and founder RPCs must reject anonymous access.');
}
try { new Function(monetizationClient); } catch (error) {
  throw new Error('Sponsored monetization client must parse: ' + error.message);
}


const sponsoredRevenueMigration = fs.readFileSync('supabase/migrations/20261226130000_malachite_sponsored_revenue_ledger.sql', 'utf8');
if (!sponsoredRevenueMigration.includes('founder_record_campaign_revenue') ||
    !sponsoredRevenueMigration.includes("'campaign_revenue','campagnes'") ||
    !sponsoredRevenueMigration.includes("'confirmed',p_amount,0,0,p_amount") ||
    !sponsoredRevenueMigration.includes('duplicate_campaign_payment_reference') ||
    !sponsoredRevenueMigration.includes('private.founder_finance_ledger') ||
    !sponsoredRevenueMigration.includes("'confirmed_revenue'") ||
    !sponsoredRevenueMigration.includes('from public, anon')) {
  throw new Error('Partner revenue must enter the existing founder ledger only after owner verification, with duplicate references blocked.');
}
if (!monetizationClient.includes('malFounderRecordCampaignRevenue') ||
    !monetizationClient.includes('founder_record_campaign_revenue') ||
    !monetizationClient.includes('p_reference: reference.value.trim()') ||
    !monetizationClient.includes('Recettes sponsorisées confirmées')) {
  throw new Error('The founder panel must record verified partner receipts and display confirmed revenue separately from impressions and clicks.');
}


const sponsoredRpcIsolation = fs.readFileSync('supabase/migrations/20261226131500_move_sponsored_rpc_helpers_private.sql', 'utf8');
if (!sponsoredRpcIsolation.includes('grant usage on schema private to anon, authenticated') ||
    !sponsoredRpcIsolation.includes('language sql security invoker') ||
    !sponsoredRpcIsolation.includes('private.founder_record_campaign_revenue') ||
    !sponsoredRpcIsolation.includes('private.founder_monetization_overview') ||
    !sponsoredRpcIsolation.includes('revoke all on function public.founder_record_campaign_revenue') ||
    !sponsoredRpcIsolation.includes('grant execute on function public.founder_record_campaign_revenue(uuid,numeric,text,text,text) to authenticated')) {
  throw new Error('Public monetization RPCs must be invoker wrappers; privileged SECURITY DEFINER implementations must stay in the private schema.');
}


const businessClient = fs.readFileSync('malachite-business.js', 'utf8');
const businessCss = fs.readFileSync('malachite-business.css', 'utf8');
const businessMigration = fs.readFileSync('supabase/migrations/20261226101922_mal_business_staging_trial_account.sql', 'utf8');
const businessGrantHardening = fs.readFileSync('supabase/migrations/20261226223500_mal_business_catalog_privilege_hardening.sql', 'utf8');
if (!html.includes('malachite-business.js?v=20261227-business-verification-status-v35') ||
    !html.includes('malachite-business.css?v=20261227-business-verification-status-v32') ||
    !workerSourceForAssets.includes('malachite-static-v474') ||
    !workerSourceForAssets.includes('malachite-business.js?v=20261227-business-verification-status-v35') ||
    !coreSource.includes('business:function(){return window.malBusinessAccount&&window.malRenderBusinessWorkspace')) {
  throw new Error('Business onboarding and workspace assets must be versioned, cached and reachable from the authenticated app.');
}
if (!businessClient.includes('onclick="mode=\\\'business\\\';draw(true)">Découvrir Malachite Business →') ||
    !businessClient.includes('window.malBusinessPendingOpen=true;') ||
    !businessClient.includes('window.sb.rpc("malachite_ai_manager_is_admin")') ||
    !coreSource.includes("var openBusinessAfterAuth=!!window.malBusinessPendingOpen;if(openBusinessAfterAuth)tab='business';") || !coreSource.includes('window.malBusinessBeginSignup().catch(function(error){') || !coreSource.includes('if(!me&&!window.malBusinessFounderDemoActive)malPageHTML=authView();') || !businessClient.includes('window.malBusinessFounderDemoActive=mbIsIsolatedPreview();')) {
  throw new Error('Business signup must be actionable, return to Business after authentication, and open the founder workspace only after server-side admin verification.');
}
if (!businessClient.includes('mal_business_create_test_account') ||
    !businessClient.includes('window.malBusinessBeginSignup=async function') ||
    !businessClient.includes('window.malRenderBusinessWorkspace') ||
    !businessClient.includes('malBusinessSelectTab') ||
    !businessCss.includes('.mb-signup-card') ||
    !businessCss.includes('.mb-trial-note')) {
  throw new Error('Business demo onboarding, real workspace navigation and responsive form styles must be present.');
}
if (!businessGrantHardening.toLowerCase().includes('revoke all privileges on table public.business_catalog_items from anon') ||
    !businessGrantHardening.toLowerCase().includes('grant select on table public.business_catalog_items to anon') ||
    !businessGrantHardening.toLowerCase().includes('revoke references, trigger, truncate') ||
    !businessGrantHardening.toLowerCase().includes('from authenticated')) {
  throw new Error('Business catalogue grants must deny anonymous writes and non-RLS table privileges to authenticated clients.');
}
if (!businessClient.includes('window.malBusinessRefresh=async function(){\n    if(mbFounderDemo)return;')) {
  throw new Error('Founder demo tab changes must not query Supabase with synthetic demo identifiers.');
}
if (!businessMigration.includes('auth.uid()') ||
    !businessMigration.includes('30 days') ||
    !businessMigration.includes('revoke all on function public.mal_business_create_test_account') ||
    !businessMigration.includes('to authenticated, service_role')) {
  throw new Error('The staging demo account RPC must be owner-scoped, time-limited and restricted to authenticated execution.');
}
if (!businessClient.includes('tab:"discover"') || !businessClient.includes('mbState.tab="discover"') || !businessClient.includes(':mbRenderFeed();') || businessClient.includes('mbRenderDiscover()') || !businessClient.includes('host==="famousnadroj-sys.github.io"') || !businessClient.includes('malachite-call-preview-[a-z0-9-]+\\.vercel\\.app')) {
  throw new Error('Business workspace must open on its real Discover renderer with a matching active tab.');
}
try { new Function(businessClient); } catch (error) {
  throw new Error('Malachite Business client must parse: ' + error.message);
}

if (!businessCss.includes('grid-template-columns:repeat(6,minmax(0,1fr))') ||
    !businessCss.includes('height:calc(62px + env(safe-area-inset-bottom,0px))') ||
    !businessCss.includes('min-width:0!important')) {
  throw new Error('Business mobile tabs must match personal navigation proportions with six equal-width items.');
}

const notificationActivationSource = fs.readFileSync('app-core.js', 'utf8');
if (!notificationActivationSource.includes('window.malActivateMessagePushFromChat(null)') ||
    !notificationActivationSource.includes("mal-notif-prompt-dismissed:") ||
    !notificationActivationSource.includes("permission==='granted'&&!pushReady")) {
  throw new Error('The home notification prompt must create a real push subscription and dismiss after the member acts.');
}

if (!notificationActivationSource.includes("if(!applying||isBusy())") ||
    !notificationActivationSource.includes("Une autre fenêtre a installé une nouvelle version.")) {
  throw new Error('Only the tab that accepted an update may reload automatically; other tabs must show a manual refresh button.');
}

const navigationStyleSource = fs.readFileSync('index.html', 'utf8');
const navigationStyleStart = navigationStyleSource.indexOf('<style id="malachite-navigation-quiet-v3">');
const navigationStyleEnd = navigationStyleSource.indexOf('</style>', navigationStyleStart);
const navigationStyleBlock = navigationStyleStart >= 0 && navigationStyleEnd > navigationStyleStart
  ? navigationStyleSource.slice(navigationStyleStart, navigationStyleEnd)
  : '';
if (!navigationStyleBlock.includes('grid-template-columns:repeat(6,minmax(0,1fr))') ||
    navigationStyleBlock.includes('grid-template-columns:repeat(8,minmax(0,1fr))') ||
    navigationStyleBlock.includes('nav#nav:has(>button:nth-child(9))') ||
    !navigationStyleBlock.includes('width:20px!important;height:20px!important')) {
  throw new Error('The six primary navigation tabs must fit evenly with consistent, legible icons.');
}
if (!appCoreSource.includes('home:\'<path d="m3 10 9-7 9 7v10')) {
  throw new Error('Discover must use a clear home icon, not the Match heart icon.');
}

const visualCacheSource = fs.readFileSync('sw.js', 'utf8');
const visualInstallStart = visualCacheSource.indexOf('const INSTALL_SHELL = [');
const visualInstallEnd = visualCacheSource.indexOf('];', visualInstallStart);
const visualInstallShell = visualInstallStart >= 0 && visualInstallEnd > visualInstallStart ? visualCacheSource.slice(visualInstallStart, visualInstallEnd) : '';
const visualAppStart = visualCacheSource.indexOf('const APP_SHELL = [');
const visualAppEnd = visualCacheSource.indexOf('];', visualAppStart);
const visualAppShell = visualAppStart >= 0 && visualAppEnd > visualAppStart ? visualCacheSource.slice(visualAppStart, visualAppEnd) : '';
for (const asset of ['./malachite-visual-refinement-v26.css','./malachite-sitewide-visual-system-v27.css']) {
  const appCount = visualAppShell.split(asset).length - 1;
  const installCount = visualInstallShell.split(asset).length - 1;
  if (appCount !== 1 || installCount !== 1) {
    throw new Error('The latest visual system stylesheets must be precached exactly once for first install and normal app refresh.');
  }
}

const businessIconSource = fs.readFileSync('malachite-business.js', 'utf8');
if (!businessIconSource.includes('stroke-width="1.85"') || !businessIconSource.includes('focusable="false"') || !businessIconSource.includes('paths[name]||paths.store')) {
  throw new Error('Business workspace icons must use the shared accessible vector treatment.');
}

const pushFoundationMigration = fs.readFileSync('supabase/migrations/20261227170044_malachite_push_notifications_foundation.sql', 'utf8');
const pushRoutingMigration = fs.readFileSync('supabase/migrations/20261227171946_malachite_push_project_url_routing.sql', 'utf8');
if (!pushFoundationMigration.includes("where name = 'malachite_push_project_url'") ||
    !pushFoundationMigration.includes("rtrim(project_url, '/')") ||
    !pushFoundationMigration.includes("revoke all on function private.enqueue_member_message_push() from public, anon, authenticated") ||
    !pushRoutingMigration.includes("where name = 'malachite_push_project_url'") ||
    !pushRoutingMigration.includes("rtrim(project_url, '/')") ||
    pushFoundationMigration.includes('sbawknyxcjslvhknomkd.supabase.co') ||
    pushRoutingMigration.includes('sbawknyxcjslvhknomkd.supabase.co')) {
  throw new Error('Message push database triggers must route through each environment’s own Vault project URL, never a hardcoded staging endpoint.');
}

const pushExperienceSource = fs.readFileSync('malachite-user-experience.js', 'utf8');
if (!pushExperienceSource.includes("else if (typeof toast === 'function') toast('Activation des notifications impossible', message)") ||
    !notificationActivationSource.includes("if(me&&me.id===uid){\n   try{localStorage.setItem('mal-notif-prompt-dismissed:'+uid,'1')}") ||
    !notificationActivationSource.includes("if(prompt)prompt.remove();")) {
  throw new Error('Push activation failures must remain visible and a delayed response must not dismiss a different account’s notification prompt.');
}
if (!html.includes('malachite-user-experience.js?v=20261227-unified-notification-activation-v7') ||
    !workerSourceForAssets.includes('malachite-user-experience.js?v=20261227-unified-notification-activation-v7') ||
    !workerSourceForAssets.includes('malachite-static-v474')) {
  throw new Error('The notification activation UX must be versioned and refreshed through the PWA cache.');
}

const installPushAssets = ['./malachite-message-push.js?v=20261221-message-push-v2','./malachite-user-experience.js?v=20261227-unified-notification-activation-v7','./admin-push.js?v=20261227-project-vapid-v2'];
for (const asset of installPushAssets) {
  const appCount = visualAppShell.split(asset).length - 1;
  const installCount = visualInstallShell.split(asset).length - 1;
  if (appCount !== 1 || installCount !== 1) {
    throw new Error('Critical notification clients must be precached exactly once for first install and normal app refresh.');
  }
}

for (const [label, shell] of [['app', visualAppShell], ['install', visualInstallShell]]) {
  const names = [...shell.matchAll(/"([^"]+)"/g)].map(match => match[1].split('?')[0]);
  if (new Set(names).size !== names.length) {
    throw new Error('The ' + label + ' cache shell must not contain duplicate asset paths.');
  }
}

const stagingCorsFiles = [
  'supabase/functions/malachite-call-push/index.ts',
  'supabase/functions/malachite-message-push/index.ts',
  'supabase/functions/malachite-admin-push/index.ts',
  'supabase/functions/malachite-jaas-token/index.ts'
];
for (const path of stagingCorsFiles) {
  const source = fs.readFileSync(path, 'utf8');
  if (!source.includes('Deno.env.get("SUPABASE_URL") === "https://sbawknyxcjslvhknomkd.supabase.co"') ||
      !source.includes('malachite-call-preview-[a-z0-9-]+-malachite4')) {
    throw new Error('Vercel preview CORS must be enabled only for the isolated staging Supabase project: ' + path);
  }
}

const adminPushClientSource = fs.readFileSync('admin-push.js', 'utf8');
if (adminPushClientSource.includes('MAL_VAPID_PUBLIC_KEY') ||
    !adminPushClientSource.includes('malachite-admin-push",{body:{action:"public-key"}}') ||
    !adminPushClientSource.includes('malachite-call-push",{body:{action:"public-key"}}') ||
    !adminPushClientSource.includes('sameVapidKey(subscription.options.applicationServerKey,publicKeyBytes)') ||
    !adminPushFunction.includes('body.action === "public-key"')) {
  throw new Error('Administrator and call push subscriptions must use the active project VAPID key and rotate mismatched subscriptions.');
}

const refinementNavigationCss = fs.readFileSync('malachite-refinement.css', 'utf8');
if (!refinementNavigationCss.includes('grid-template-columns:repeat(6,minmax(0,1fr))') ||
    refinementNavigationCss.includes('grid-template-columns:repeat(8,minmax(0,1fr))') ||
    refinementNavigationCss.includes('grid-template-columns:repeat(9,minmax(0,1fr))') ||
    refinementNavigationCss.includes('nav#nav:has(>button:nth-child(9))')) {
  throw new Error('The legacy navigation stylesheet must not override the six-tab mobile navigation.');
}

const updateNoticeContract = [
  "Nouvelle actualisation du site Malachite",
  "Actualiser maintenant",
  "reg.waiting.postMessage({type:'SKIP_WAITING'})",
  "if(!applying||isBusy())",
  "Une autre fenêtre a installé une nouvelle version.",
  "Actualiser cet onglet"
];
const skipWaitingCalls = workerSourceForAssets.match(/self\.skipWaiting\(\)/g) || [];
if (updateNoticeContract.some((part) => !coreSource.includes(part)) ||
    skipWaitingCalls.length !== 1 ||
    !workerSourceForAssets.includes('if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();')) {
  throw new Error('PWA updates must require an explicit tap, protect active calls/forms, and leave other open tabs on a manual refresh button.');
}


const chatPushPromptExperience = fs.readFileSync('malachite-user-experience.js', 'utf8');
const chatPushPromptCore = fs.readFileSync('app-core.js', 'utf8');
if (!chatPushPromptExperience.includes('malChatPushPromptDismissedForCurrentUser') ||
    !chatPushPromptExperience.includes("mal-chat-push-prompt-dismissed:' + user.id") ||
    !chatPushPromptExperience.includes('if (chatPrompt) chatPrompt.remove()') ||
    !chatPushPromptCore.includes('window.malChatPushPromptDismissedForCurrentUser&&window.malChatPushPromptDismissedForCurrentUser()')) {
  throw new Error('The chat notification prompt must dismiss on first interaction and stay hidden for that account even when browser permission is denied.');
}
