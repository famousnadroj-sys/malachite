// Compatibility marker retained for release-version synchronization: malachite-static-v318.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const worker = fs.readFileSync('sw.js', 'utf8');
const app = fs.readFileSync('app-core.js', 'utf8');
const ux = fs.readFileSync('malachite-user-experience.js', 'utf8');
const html = fs.readFileSync('index.html', 'utf8');

test('published releases advance the cache key so installed clients fetch the new shell', () => {
  assert.match(worker, /const CACHE = "malachite-static-v\d+";/);
  assert.match(worker, /const APP_SHELL = \[/);
  assert.match(worker, /const INSTALL_SHELL = \[/);
});

test('verified release assets load cache-first and fetch only on a cache miss', () => {
  const navStart = worker.indexOf('if (request.mode === "navigate") {');
  const staticStart = worker.indexOf('const staticPaths', navStart);
  const nav = navStart >= 0 && staticStart > navStart ? worker.slice(navStart, staticStart) : '';
  const source = staticStart >= 0 ? worker.slice(staticStart) : '';
  assert.ok(nav.includes('const scopePath = new URL(self.registration.scope).pathname;'));
  assert.ok(nav.includes('const isAppHome = url.pathname === scopePath || url.pathname === scopePath + "index.html";'));
  assert.ok(nav.includes('if (!isAppHome)'));
  assert.ok(nav.includes('const response = await fetch(request, { cache: "no-cache" })'));
  assert.ok(nav.indexOf('if (!isAppHome)') < nav.indexOf('const cached = await cache.match("./")'));
  assert.ok(nav.includes('await cache.put(request, response.clone())'));
  assert.ok(nav.includes('const cached = await cache.match("./")'));
  assert.ok(nav.includes('if (cached) return cached;'));
  assert.ok(source.includes('const cached = await cache.match(request)'));
  assert.ok(source.includes('if (cached) return cached;'));
  assert.ok(source.includes('const response = await fetch(request, { cache: "no-cache" })'));
  assert.ok(source.includes('await cache.put(request, response.clone())'));
  assert.doesNotMatch(nav, /AbortSignal\.timeout\(12000\)/);
  assert.doesNotMatch(source, /AbortSignal\.timeout\(12000\)/);
});


test('public footer opens the dedicated presentation document with a base-safe relative URL', () => {
  assert.ok(html.includes('<a href="./decouvrir.html">À propos de MALACHITE · Présentation et phase pilote</a>'));
  const page = fs.readFileSync('decouvrir.html', 'utf8');
  assert.ok(page.includes('<link rel="canonical" href="https://famousnadroj-sys.github.io/malachite/decouvrir.html">'));
  assert.ok(page.includes('<title>Découvrir MALACHITE'));
});

test('public presentation is pre-cached and served immediately even when offline', () => {
  const navStart = worker.indexOf('if (request.mode === "navigate") {');
  const staticStart = worker.indexOf('const staticPaths', navStart);
  const nav = navStart >= 0 && staticStart > navStart ? worker.slice(navStart, staticStart) : '';
  assert.ok(worker.includes('const INSTALL_SHELL = ["./", "./decouvrir.html"'));
  assert.ok(nav.includes('const presentationPath = new URL("./decouvrir.html", self.registration.scope).pathname;'));
  assert.ok(nav.includes('if (url.pathname === presentationPath)'));
  assert.ok(nav.includes('const cached = await cache.match(presentationUrl);'));
  assert.ok(nav.includes('if (cached) return cached;'));
  assert.ok(nav.includes('return cached || Response.error()'));
  assert.ok(nav.indexOf('if (url.pathname === presentationPath)') < nav.indexOf('if (!isAppHome)'));
  assert.ok(nav.includes('const cached = await cache.match("./")'));
});

test('critical shell installation retries once with a bounded timeout', () => {
  assert.match(worker, /async function fetchRequiredAsset\(path\)/);
  assert.match(worker, /attempt < 2/);
  assert.match(worker, /AbortSignal\.timeout\(30000\)/);
  assert.match(worker, /if \(attempt === 0\) await new Promise/);
  assert.match(worker, /await caches\.delete\(CACHE\)/);
});

test('new service worker waits for the member before activating and refreshing the PWA', () => {
  const installStart = worker.indexOf('self.addEventListener("install"');
  const messageStart = worker.indexOf('self.addEventListener("message"', installStart);
  const installSource = worker.slice(installStart, messageStart);
  assert.doesNotMatch(installSource, /skipWaiting/);
  assert.match(worker, /event\.data\.type === "SKIP_WAITING"\) self\.skipWaiting\(\);/);
  assert.match(app, /var hadController=!!navigator\.serviceWorker\.controller/);
  assert.match(app, /window\.location\.reload\(\)/);
  assert.match(app, /Termine ton appel avant d’actualiser Malachite/);
});
test('Add to Home Screen remains available in browser mode and dismissal is not persisted', () => {
  assert.match(html, /id="malInstallBanner"/);
  assert.doesNotMatch(html, /display-mode:standalone[^}]*#malInstallBanner/);
  assert.doesNotMatch(app, /malInstallDismissed/);
  assert.match(app, /function malDismissInstall\(\).*el\.remove\(\)/);
});

test('profile refresh does not clear the last successful member list', () => {
  assert.match(app, /var preserveCachedProfiles=loadedUid===uid&&profileListStatus==='ready'/);
  assert.match(app, /profileListStatus=preserveCachedProfiles\?'ready':'error'/);
  assert.match(app, /if\(!preserveCachedProfiles\)\{/);
  assert.match(app, /if\(!preserveCachedProfiles\)priv=\{\}/);
  assert.match(app, /var cachedMine=mine,directMine=!self\.error&&self\.data\?self\.data:null/);
  assert.match(app, /if\(directMine\)mine=directMine;\s*else if\(cachedMine\)mine=cachedMine/);
  assert.match(app, /var privateDataPromise=Promise\.resolve\(\)/);
  assert.match(app, /var selfProfilePromise=retryProfileQuery\(function\(\)\{return sb\.from\('profiles'\)\.select\(profileColumns\)\.eq\('id',uid\)\.maybeSingle\(\)\},5500\)/);\n  assert.match(app, /self=await selfProfilePromise/);
  assert.match(app, /var discoveryListPromise=Promise\.resolve\(selfProfilePromise\)/);
});

test('manual refresh waits for the active view and bypasses warm cache', () => {
  assert.match(app, /function load\(force\)/);
  assert.match(app, /if\(!force&&loadedUid===uid&&profileListStatus==='ready'/);
  assert.match(app, /loadInternal\(!!force\)/);
  assert.match(app, /function go\(t,forceRefresh\)/);
  assert.match(app, /if\(t==='me'\)\{[\s\S]*?loadMyAvis\(\)[\s\S]*?my_blocked_profiles[\s\S]*?return malLoadDiscoveryExtras\(me\.id\)/);
  assert.match(app, /function malLoadDiscoveryExtras\(uid\)/);
  assert.match(app, /tab==='me'\)return/);
  assert.match(app, /malBoundedRequest\(query,7000,'Chargement des avis'\)/);
  assert.match(app, /Promise\.allSettled\(\[loadAns\(\),loadMatchData\(\)\]\)/);
  assert.match(app, /var malLastRenderedHTML=null,malLastRenderedTab=null/);
  assert.match(app, /generation===malNavigationGeneration/);
  assert.match(ux, /window\.go\(window\.tab \|\| 'home', true\)/);
  assert.match(app, /refreshTask=Promise\.resolve\(loadChat\(\)\)/);
  assert.match(app, /return safeRefresh;/);
  assert.doesNotMatch(app, /malNavigationReleaseTimer|malNavigationRenderHold/);
  assert.match(app, /if\(coalesceRender\)draw\(true\);/);
  assert.match(app, /if\(tab===t&&generation===malNavigationGeneration\)draw\(true\);/);
  assert.match(ux, /Promise\.all\(\[navigationTask, refreshInbox\(true\)\]\)/);
  assert.doesNotMatch(ux, /setTimeout\(function \(\) \{ button\.disabled = false/);
});

test('unread message badges use recipient-scoped server timestamps, not the device clock', () => {
  assert.match(app, /Opening a conversation marks every currently synchronized incoming message as read/);
  assert.match(app, /includeLatest\(allMsgs\);/);
  assert.match(app, /new Date\(m\.created_at\)\.getTime\(\)/);
  assert.match(app, /m\.a===me\.id&&m\.de!==me\.id/);
  assert.match(app, /m\.a===me\.id&&m\.de==o/);
  assert.doesNotMatch(app, /function markSeen\(id\)\{seen\[id\]=Date\.now\(\)/);
});

test('foreground resume invalidates stale profile reads and rebuilds realtime connections', () => {
  assert.match(app, /if\(malProfileLoadPromise&&malProfileLoadUid===uid\)\{[\s\S]*?if\(!force\)return malProfileLoadPromise;[\s\S]*?loadSeq\+\+;malProfileLoadPromise=null;malProfileLoadUid=null;/);
  assert.match(app, /return task\.finally\(function\(\)\{if\(malProfileLoadPromise===task\)/);
  assert.match(app, /async function malResumeSession\(\)[\s\S]*?subOn=false;msgRealtimeReady=false;[\s\S]*?restartPresence\(\);sub\(\);startBackgroundTaskTimers\(\);[\s\S]*?await load\(true\)/);
  assert.match(app, /window\.addEventListener\('pageshow',function\(e\)\{malResumeSession\(\)/);
  assert.match(app, /window\.addEventListener\('focus',function\(\)\{malResumeSession\(\)\}/);
  assert.match(app, /document\.addEventListener\('visibilitychange',function\(\)\{if\(!document\.hidden\)malResumeSession\(\)\}/);
  assert.match(app, /window\.addEventListener\('online',function\(\)\{malResumeSession\(\)\}/);
  assert.match(app, /window\.addEventListener\('pagehide',function\(\)\{stopBackgroundTaskTimers\(\);beat\(true\)\}/);
});

test('profile and notification refreshes have bounded network waits', () => {
  assert.ok(app.includes('async function retryProfileQuery(makeQuery,timeoutMs)'));
  assert.ok(app.includes('Promise.race([Promise.resolve(query),timeoutPromise])'));
  assert.ok(app.includes("reject(new Error('Lecture Supabase interrompue après '+timeout+' ms.'))"));
  assert.ok(app.includes('if(controller)controller.abort();'));
  assert.match(app, /for\(var attempt=0;attempt<2;attempt\+\+\)/);
  assert.match(app, /if\(r\.error\)\{msg='Impossible de charger les rendez-vous/);
  assert.match(ux, /malBoundedRequest\(window\.sb\.from\('user_notifications'\)/);
  assert.ok(ux.includes("15000,'Chargement des notifications'") && ux.includes("15000,'Comptage des notifications'"));
});

test('notification refresh distinguishes loading, empty and network failure', () => {
  assert.match(ux, /inbox\.loadedUserId && inbox\.loadedUserId !== user\.id/);
  assert.match(ux, /inbox\.error = error/);
  assert.match(ux, /Chargement des notifications/);
  assert.match(ux, /data-action="retry-notifications"/);
  assert.match(ux, /inbox\.rows = results\[0\]\.data \|\| \[\]/);
  assert.match(ux, /inbox\.loading = false;\s+if \(inbox\.drawer\) renderInbox\(\)/);
});

test('companion bubble stays bounded on small screens', () => {
  assert.match(html, /max-height:min\(35vh,220px\);overflow-y:auto;overscroll-behavior:contain/);
});


test('Supabase CDN fallback uses the published UMD filename', () => {
  assert.ok(worker.includes('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js'));
  assert.ok(worker.includes('https://unpkg.com/@supabase/supabase-js@2.120.1/dist/umd/supabase.js'));
  assert.doesNotMatch(worker, /supabase\.min\.js/);
});

 
test('an open conversation refreshes messages immediately after network reconnection', () => {
  assert.match(app, /window\.addEventListener\('online',function\(\)\{malResumeSession\(\)\}/);
  const start = app.indexOf('async function malResumeSession(){');
  const end = app.indexOf("document.addEventListener('visibilitychange',function(){if(!document.hidden)malResumeSession()", start);
  assert.ok(start >= 0 && end > start, 'foreground recovery must be a bounded, explicit lifecycle handler');
  assert.match(app.slice(start, end), /if\(tab==='chat'&&open\)\{await loadChat\(\);if\(revision!==malAuthRevision\|\|!me\|\|me\.id!==next\.id\)return\}/);
});
