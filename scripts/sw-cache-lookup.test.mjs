import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const worker = fs.readFileSync('sw.js', 'utf8');
const app = fs.readFileSync('app-core.js', 'utf8');
const ux = fs.readFileSync('malachite-user-experience.js', 'utf8');
const html = fs.readFileSync('index.html', 'utf8');

test('versioned assets prefer the current network release and use cache only offline', () => {
  const start = worker.indexOf('const staticPaths');
  const source = start >= 0 ? worker.slice(start) : '';
  const exact = source.indexOf('const cachedExact = cachePromise.then');
  const network = source.indexOf('const refresh = fetch(request, {');
  const response = source.indexOf('refresh.then(async (fresh) =>');
  const fresh = source.indexOf('if (fresh) return fresh;', response);
  const cached = source.indexOf('if (cached) return cached;', response);
  const stale = source.indexOf('cache.match(request, { ignoreSearch: true })', response);
  assert.ok(exact >= 0, 'exact versioned cache entry remains available for offline fallback');
  assert.ok(network > exact, 'network refresh is started');
  assert.ok(response > network && fresh > response, 'successful network content wins over stale cache');
  assert.ok(cached > fresh, 'exact cache is consulted only after network failure');
  assert.ok(stale > cached, 'ignoreSearch remains the final offline fallback');
  assert.match(worker, /cache: "no-cache"/);
  assert.ok(worker.includes('AbortSignal.timeout(12000)'));
  assert.match(worker, /event\.waitUntil\(refresh\.then\(\(\) => undefined\)\)/);
});

test('critical shell installation retries once with a bounded timeout', () => {
  assert.match(worker, /async function fetchRequiredAsset\(path\)/);
  assert.match(worker, /attempt < 2/);
  assert.match(worker, /AbortSignal\.timeout\(30000\)/);
  assert.match(worker, /if \(attempt === 0\) await new Promise/);
  assert.match(worker, /await caches\.delete\(CACHE\)/);
});

test('new service worker activates cached releases and refreshes existing PWA clients safely', () => {
  assert.match(worker, /await self\.skipWaiting\(\);/);
  assert.match(worker, /event\.data\.type === "SKIP_WAITING"/);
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
  assert.match(app, /self=await retryProfileQuery\(function\(\)\{return sb\.from\('profiles'\)\.select\(profileColumns\)\.eq\('id',uid\)\.maybeSingle\(\)\},7000\)/);
  assert.match(app, /var discoveryListPromise=Promise\.resolve\(\)/);
});

test('manual refresh waits for the active view and bypasses warm cache', () => {
  assert.match(app, /function load\(force\)/);
  assert.match(app, /if\(!force&&loadedUid===uid&&profileListStatus==='ready'/);
  assert.match(app, /loadInternal\(!!force\)/);
  assert.match(app, /function go\(t,forceRefresh\)/);
  assert.match(app, /if\(t==='me'\)\{[\s\S]*?loadMyAvis\(\)[\s\S]*?my_blocked_profiles[\s\S]*?return malLoadDiscoveryExtras\(me\.id\)/);
  assert.match(app, /function malLoadDiscoveryExtras\(uid\)/);
  assert.match(app, /tab==='me'\)return/);
  assert.match(app, /AbortSignal\.timeout\(7000\)/);
  assert.match(app, /Promise\.allSettled\(\[loadAns\(\),loadMatchData\(\)\]\)/);
  assert.match(app, /var malLastRenderedHTML=null,malLastRenderedTab=null/);
  assert.match(app, /generation===malNavigationGeneration/);
  assert.match(ux, /window\.go\(window\.tab \|\| 'home', true\)/);
  assert.match(app, /refreshTask=Promise\.resolve\(loadChat\(\)\)/);
  assert.match(app, /return safeRefresh;/);
  assert.match(app, /malNavigationReleaseTimer=window\.setTimeout\(function\(\)/);
  assert.match(app, /\},1800\);/);
  assert.match(ux, /Promise\.all\(\[navigationTask, refreshInbox\(true\)\]\)/);
  assert.doesNotMatch(ux, /setTimeout\(function \(\) \{ button\.disabled = false/);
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
  assert.match(app, /async function retryProfileQuery\(makeQuery,timeoutMs\)/);
  assert.match(app, /for\(var attempt=0;attempt<2;attempt\+\+\)/);
  assert.match(app, /AbortSignal\.timeout\(timeoutMs\|\|7000\)/);
  assert.match(app, /if\(r\.error\)\{msg='Impossible de charger les rendez-vous/);
  assert.match(ux, /AbortSignal\.timeout\(15000\)/);
  assert.match(ux, /query\.abortSignal\(notificationSignal\)/);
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
  assert.match(app.slice(start, end), /if\(tab==='chat'&&open\)await loadChat\(\)/);
});
