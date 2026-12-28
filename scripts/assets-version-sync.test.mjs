import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8');
const html = read('index.html');
const worker = read('sw.js');
const validation = read('scripts/validate.mjs');
const liveSmoke = read('scripts/smoke-live-pages.mjs');
const artifactSmoke = read('scripts/smoke-deployed-site.mjs');
const appCore = read('app-core.js');

test('editorial stylesheet is applied after all legacy inline styles and cached as the active shell asset', () => {
  const cssKey = './malachite-stories.css?v=20261225-discover-photo-autoplay-v2';
  assert.ok(html.includes(cssKey), 'HTML missing current editorial stylesheet URL');
  assert.ok(worker.includes(cssKey), 'service worker missing current editorial stylesheet URL');
  assert.ok(html.includes('id="malachite-editorial-cascade-v2"'), 'editorial cascade layer is missing');
  assert.ok(html.indexOf('id="malachite-editorial-cascade-v2"') > html.indexOf('id="malachite-quiet-romantic-polish-v1"'), 'editorial layer must follow legacy visual styles');
  assert.ok(html.indexOf('id="malachite-editorial-cascade-v2"') < html.indexOf('id="mal-chat-unified-v1"'), 'authoritative chat skin must remain last');
});

test('active refinement stylesheet is cached for installed clients and keeps the brand readable on its white header', () => {
  const refinementMatch = html.match(/malachite-refinement[.]css[?]v=([^"' ]+)/);
  assert.ok(refinementMatch, 'index.html missing active refinement stylesheet');
  const refinementKey = 'malachite-refinement.css?v=' + refinementMatch[1];
  const refinement = read('malachite-refinement.css');
  assert.ok(worker.includes(refinementKey), 'service worker missing active refinement stylesheet');
  assert.ok(refinement.includes('body:not(.mal-chat-mode):not(.mal-chat-inbox-mode) main#v .card'), 'active refinement must preserve the existing card polish');
  assert.ok(refinement.includes('header .brand{color:#bd285f!important;-webkit-text-fill-color:#bd285f!important;'), 'base brand contrast must match the white header');
  assert.ok(refinement.includes('html body:not(.mal-chat-mode):not(.mal-chat-inbox-mode)>header .lg0>.brand{'), 'final high-specificity brand guard must override legacy white/transparent fills');
  assert.ok(refinement.includes('-webkit-text-fill-color:#bd285f!important;'), 'brand must never inherit a transparent or white text fill on the white header');
});

test('professional v25 refinement is versioned and isolated from chat modes', () => {
  const asset = './' + html.match(/malachite-refinement[.]css[?]v=([^\"' ]+)/)?.[0];
  const refinement = read('malachite-refinement.css');
  const layer = refinement.slice(refinement.indexOf('/* MALACHITE v24 — complete product-surface refinement'));
  assert.ok(html.includes(asset), 'HTML missing professional v25 stylesheet URL');
  assert.equal(worker.split(asset).length - 1, 2, 'both Service Worker shells must cache the professional v25 stylesheet');
  assert.ok(layer.includes('body:not(.mal-chat-mode):not(.mal-chat-inbox-mode)>header'), 'v25 must refine the non-chat app header');
  assert.ok(layer.includes('main#v .card'), 'v25 must refine the existing product and content cards');
  assert.ok(!layer.includes('body.mal-chat-mode main#v .card') && !layer.includes('body.mal-chat-inbox-mode main#v .card'), 'v25 must not change chat or inbox card geometry');
  assert.ok(liveSmoke.includes('malachite-refinement.css?v=20261228-dating-discovery-feed-v39'), 'live Pages smoke must continue verifying the currently deployed production stylesheet until the candidate is approved');
  assert.ok(validation.includes(asset), 'release validation must verify the v24 stylesheet');
});

test('primary navigation uses distinct purpose-built SVG icons for every destination', () => {
  for (const key of ['home','match','search','calls','chat','rdv','offres','me','adm']) {
    assert.ok(appCore.includes(key + ":'<"), 'missing dedicated SVG icon for ' + key);
  }
});

test('Story creator JavaScript is cache-busted in both service-worker shells and the production page', () => {
  const storyKey = 'malachite-stories.js?v=20261228-story-social-prefill-v8';
  assert.ok(html.includes(storyKey), 'HTML missing current Story module URL');
  assert.ok(worker.includes(storyKey), 'service worker missing current Story module URL');
  assert.ok(read('malachite-stories.js').includes('MAX_VIDEO_SECONDS=60'), 'Story videos must allow up to 60 seconds');
  assert.ok(read('malachite-stories.js').includes("rpc('create_story'"), 'Story publishing must use the authenticated secure RPC');
  assert.ok(read('malachite-stories.js').includes('La vidéo ne doit pas dépasser 1 minute.'), 'Story duration message must match the 60-second limit');
});

test('signup uses real-person photography and matching versioned app and PWA assets', () => {
  const appCoreKey = './app-core.js?v=20261228-social-bridge-v32';
  const businessKey = './malachite-business.js?v=20261228-business-preparation-polish-v36';
  const couplePhoto = 'https://images.pexels.com/photos/32103487/';
  const professionalPhoto = 'https://images.pexels.com/photos/3869649/';
  const businessModule = read('malachite-business.js');
  const publicHeroPhoto = 'https://images.pexels.com/photos/32103487/pexels-photo-32103487/free-photo-of-happy-african-couple-enjoying-time-together-outdoors.jpeg?auto=compress&amp;cs=tinysrgb&amp;w=900';
  assert.ok(html.includes(publicHeroPhoto), 'first public paint must show authentic people, not abstract placeholder artwork');
  assert.ok(read('app-core.js').includes(publicHeroPhoto), 'interactive public landing must keep the same authentic photo hero');
  assert.ok(html.includes('id="mal-public-landing-cleanup"') && html.includes('body:has(main.ml-public-entry) #malachite-companion'), 'public landing must keep floating mascot/share controls out of the first impression');
  assert.ok(html.includes('grid-template-columns:repeat(3,minmax(0,1fr))'), 'desktop public feature cards must form two balanced rows of three');
  assert.ok(html.includes('body:has(main.ml-public-entry) .mal-share-row') && html.includes('body:has(main.ml-public-entry) #malInstallBanner'), 'public landing must not be crowded by install/share banners before account creation');
  assert.ok(read('malachite-share.js').includes('function syncPublicLanding()') && read('malachite-share.js').includes('new MutationObserver(syncPublicLanding)'), 'floating share launcher and install banner must stay hidden on public landing and return in member space');
  const shareKey = './malachite-share.js?v=20261228-public-landing-clean-v2';
  assert.ok(html.includes(shareKey) && worker.includes(shareKey), 'HTML and service worker must load the same versioned public share launcher');
  const publicHeroStart = html.indexOf('class="ml-public-art ml-public-photo-stage"');
  const publicHeroEnd = html.indexOf('</div></section>', publicHeroStart);
  const publicHeroMarkup = html.slice(publicHeroStart, publicHeroEnd);
  assert.ok(publicHeroMarkup.includes('images.pexels.com/photos/32103487') && !publicHeroMarkup.includes('ml-public-glass'), 'real member photography must remain unobstructed in the public hero');
  assert.ok(html.includes(businessKey), 'HTML missing current business signup URL');
  assert.ok(worker.includes(businessKey), 'service worker missing current business signup URL');
  assert.ok(businessModule.includes('onclick="malBusinessBeginSignup()"') && businessModule.includes('Créer mon compte professionnel →'), 'professional choice must provide a direct account-creation action');
  assert.ok(businessModule.includes('Découvrir l’espace Business'), 'professional choice must keep a separate Business discovery action');
  assert.ok(appCore.includes('ACCÈS PROFESSIONNEL · ÉTAPE 1/2') && appCore.includes('Aucun deuxième compte personnel à créer'), 'professional signup must explain the single-identity, two-step flow');
  assert.ok(appCore.includes('window.malBusinessBeginSignup?window.malBusinessBeginSignup()'), 'fallback signup choice must preserve the direct professional signup action');
  assert.ok(html.includes('malachite-business.css?v=20261228-signup-choice-polish-v13'), 'HTML missing signup choice overlay polish');
  assert.ok(worker.includes('malachite-business.css?v=20261228-signup-choice-polish-v13'), 'service worker missing signup choice overlay polish');
  assert.ok(read('malachite-business.css').includes('body:has(.mb-choice-page) .mb-choice-bottom-actions{display:none!important}'), 'signup choice screen must not show duplicate floating navigation');
  assert.ok(read('malachite-business.css').includes('body:has(.mb-choice-page) nav#nav,body:has(.mb-choice-page) #ml-mascot,body:has(.mb-choice-page) #malachite-mascot{display:none!important}'), 'signup choice screen must hide global navigation and floating mascot');
  assert.ok(appCore.includes("document.body.classList.toggle('mal-signup-choice-screen',malSignupChoiceActive)"), 'signup choice screen must explicitly scope global shell visibility');
  assert.ok(read('malachite-business.css').includes('body.mal-signup-choice-screen #nav,body.mal-signup-choice-screen #ml-mascot,body.mal-signup-choice-screen #malachite-mascot,body.mal-signup-choice-screen #malachite-companion'), 'signup choice screen must hide the global nav and all floating mascots on older mobile WebViews');
  assert.ok(read('malachite-business.css').includes('.mb-choice-page>nav.mb-top{position:relative!important;inset:auto!important;left:auto!important;right:auto!important;top:auto!important;bottom:auto!important;'), 'signup brand header must not inherit the global fixed bottom-nav rules');
  assert.ok(validation.includes('malachite-business.js?v=20261228-business-preparation-polish-v36'), 'validation missing current business signup URL');
  assert.ok(liveSmoke.includes('malachite-business.js?v=20261228-business-preparation-polish-v36'), 'live smoke missing current business signup URL');
  assert.ok(artifactSmoke.includes('malachite-business.js?v=20261228-business-preparation-polish-v36'), 'artifact smoke missing current business signup URL');
  for (const source of [appCore, businessModule]) {
    assert.ok(source.includes(couplePhoto), 'dating signup must use real-person photography');
    assert.ok(source.includes(professionalPhoto), 'business signup must use real-person photography');
    assert.ok(source.includes('loading="eager" decoding="async" fetchpriority="high"'), 'signup photos must load eagerly');
  }
  assert.ok(html.includes(appCoreKey), 'HTML missing current app-core URL');
  assert.ok(worker.includes(appCoreKey), 'service worker missing current app-core URL');
  assert.ok(validation.includes('app-core.js?v=20261228-social-bridge-v32'), 'validation missing current app-core URL');
  assert.ok(liveSmoke.includes('app-core.js?v=20261228-social-bridge-v32'), 'live smoke missing current app-core URL');
  assert.ok(artifactSmoke.includes('app-core.js?v=20261228-social-bridge-v32'), 'artifact smoke missing current app-core URL');
});
test('signup captures an optional conversation prompt and profile completion rewards profile content rather than private phone disclosure', () => {
  assert.ok(appCore.includes('id="suPromptQuestion"'), 'signup must offer a prompt question');
  assert.ok(appCore.includes('id="suPromptAnswer"'), 'signup must collect the prompt answer');
  assert.ok(appCore.includes('prompts:d.prompts||[]'), 'signup must preserve the answer in auth metadata');
  assert.ok(appCore.includes('prompts:initialPrompts'), 'initial profile creation must persist validated prompt content');
  assert.ok(appCore.includes('function qaHtml(p)'), 'member prompts must be visible on profile cards and profile details');
  const meterStart = appCore.indexOf('function meter()');
  const meterEnd = appCore.indexOf('function cands()', meterStart);
  const meter = appCore.slice(meterStart, meterEnd);
  assert.ok(meter.includes('(m.prompts||[]).length'), 'profile completion must reward conversation prompts');
  assert.equal(meter.includes('priv.telephone'), false, 'private phone disclosure must not be required for profile completion');
});

test('message notification prompt remembers activation and dismissal choices', () => {
  const app = read('app-core.js');
  const experience = read('malachite-user-experience.js');
  assert.ok(app.includes('malMessagePushPromptHandledForCurrentUser'), 'the message prompt must stay hidden after a member has made a choice');
  assert.ok(app.includes('malDismissMessagePushPromptFromChat'), 'members must be able to dismiss the prompt');
  assert.ok(experience.includes('mal-message-push-prompt-handled:'), 'the choice must persist per member on this device');
});

test('Découvrir profile photo recovery is shipped with the current app-core and cache versions', () => {
  const app = read('app-core.js');
  assert.ok(app.includes('var coverRecovery=avatarCover?'));
  assert.ok(app.includes('malRefreshAvatar(this,this.dataset.profileId)'));
  assert.ok(app.includes('malRefreshProfilePhoto(this,this.dataset.profileId,0)'));
});

test('chat photos and videos provide a visible responsive preview, full viewer, sound controls and download actions', () => {
  const app = read('app-core.js');
  assert.ok(app.includes('class="chat-video-card"'), 'video messages must render as a visible media card');
  assert.ok(app.includes('controls playsinline preload="metadata"'), 'inline videos must expose native play and sound controls');
  assert.ok(app.includes('async function sendVideo(el)'), 'video attachment input must have a working sender');
  assert.ok(app.includes('function viewVideo('), 'videos must open in a dedicated viewer');
  assert.ok(app.includes('function viewAudio('), 'voice messages must open in a dedicated audio viewer');
  assert.ok(app.includes('chat-audio-card') && app.includes('playsinline'), 'voice messages must expose playable controls and media actions');
  assert.ok(app.includes('function downloadChatMedia('), 'chat media must provide a download action');
  assert.ok(app.includes('onclick="viewImg(this.src,event)"'), 'photos must open in the image viewer');
  assert.ok(app.includes('⬇ Télécharger'), 'video download action must be visible');
  assert.ok(html.includes('.chat-video-card') && html.includes('.mal-video-full'), 'responsive video viewer styles must ship in the app shell');
});

test('AI Manager timeout release is versioned in HTML and service worker', () => {
  const aiKey = 'malachite-ai.js?v=20261217-ai-manager-request-timeouts-v1';
  assert.ok(html.includes(aiKey), 'HTML missing current AI Manager URL');
  assert.ok(worker.includes(aiKey), 'service worker missing current AI Manager URL');
  assert.ok(validation.includes(aiKey), 'validation missing current AI Manager URL');
  assert.ok(artifactSmoke.includes(aiKey), 'artifact smoke missing current AI Manager URL');
});

test('offer cards use compact integrated Malachite visuals with synchronized cache keys', () => {
  const offerKey = '20261228-group-call-sdk-bridge-v1';
  const calls = read('calls.js');
  assert.ok(html.includes('./calls.js?v=' + offerKey), 'HTML missing compact offer visual URL');
  assert.ok(worker.includes('./calls.js?v=' + offerKey), 'service worker missing compact offer visual URL');
  assert.ok(validation.includes(offerKey), 'validation missing compact offer visual URL');
  assert.ok(liveSmoke.includes(offerKey), 'live smoke must verify the same call asset after the candidate is released');
  assert.ok(calls.includes('.mal-offer-visual{') && calls.includes('height:94px') && calls.includes('height:84px'), 'offer illustrations must stay compact on desktop and mobile');
  assert.ok(calls.includes('class="mal-offer-name"') && calls.includes("String(title).replace(/^[^A-Za-zÀ-ÿ]+/,'').trim()"), 'each offer illustration must display its own readable offer name');
  assert.ok(calls.includes('font-size:15px') && calls.includes('font-size:13px') && calls.includes('mal-offer-visual-symbol') && calls.includes('mal-offer-mark'), 'offer names must be prominent while retaining the compact brand mark and service symbol');
});

test('release cache marker is aligned across worker, validation and deployment smoke tests', () => {
  const cacheMatch = worker.match(/const CACHE = ["'](malachite-static-v[0-9]+)["']/);
  assert.ok(cacheMatch, 'service worker must declare a versioned static cache key');
  const cacheMarker = cacheMatch[1];
  assert.ok(validation.includes('currentCacheMarker'), 'validation must derive the active cache marker dynamically');
  assert.ok(/assert\.match\(worker,.*malachite-static-v.*d\+/.test(read('scripts/sw-cache-lookup.test.mjs')), 'cache lookup test must accept versioned cache keys');
  assert.ok(liveSmoke.includes('const CACHE ='), 'live smoke must inspect the current cache declaration');
  assert.ok(artifactSmoke.includes('const CACHE ='), 'deployed smoke must inspect the current cache declaration');
  assert.ok(Number(cacheMarker.replace('malachite-static-v', '')) >= 391, 'release cache must be advanced for the current candidate');
});

test('premium profile photo recovery is cache-busted across HTML, service worker and deployment checks', () => {
  const asset = './malachite-premium-profiles.js?v=20261218-profile-viewer-async-photos-v2';
  assert.ok(html.includes(asset), 'HTML missing current premium profile viewer URL');
  assert.ok(worker.includes(asset), 'service worker missing current premium profile viewer URL');
  assert.ok(validation.includes(asset), 'validation missing current premium profile viewer URL');
  assert.ok(liveSmoke.includes(asset.slice(2)), 'live smoke missing current premium profile viewer URL');
  assert.ok(artifactSmoke.includes(asset.slice(2)), 'deployed smoke missing current premium profile viewer URL');
});


test('chat UI runtime fix is cache-busted across HTML, worker and deployment checks', () => {
  const chatKey = './malachite-chat-ui.js?v=20261219-chat-ui-runtime-fix-v2';
  assert.ok(html.includes(chatKey), 'HTML missing current chat UI URL');
  assert.ok(worker.includes(chatKey), 'service worker missing current chat UI URL');
  assert.ok(validation.includes(chatKey), 'validation missing current chat UI URL');
  assert.ok(liveSmoke.includes(chatKey.slice(2)), 'live smoke missing current chat UI URL');
  assert.ok(artifactSmoke.includes(chatKey.slice(2)), 'deployed smoke missing current chat UI URL');
  assert.equal(read('malachite-chat-ui.js').includes('IC.centre='), false, 'chat UI must not execute an assignment to an undefined IC global');
});


test('the dependency loader waits until deferred modules finish before starting app-core', () => {
  assert.ok(html.includes('document.addEventListener("DOMContentLoaded",domReadyNow,{once:true})'));
  assert.ok(html.includes('if(!domReady){coreWanted=true;return;}'));
  assert.ok(html.includes('window.addEventListener("load",domReadyNow,{once:true})'));
});


test('site typography alignment layer is versioned and isolated from chat and inbox', () => {
 const asset = './' + html.match(/malachite-refinement[.]css[?]v=([^\"' ]+)/)?.[0];
 const refinement = read('malachite-refinement.css');
 assert.ok(html.includes(asset), 'HTML missing typography alignment stylesheet URL');
 assert.equal(worker.split(asset).length - 1, 2, 'both Service Worker shells must cache the typography stylesheet');
 const layer = refinement.slice(refinement.lastIndexOf('/* MALACHITE — typographic alignment pass.'));
 assert.ok(layer.includes('text-wrap:balance') && layer.includes('text-wrap:pretty'), 'typography layer must balance headings and paragraph wrapping');
 assert.ok(layer.includes('body.mal-chat-mode main#v :is(h1,h2,h3,h4)'), 'typography layer should include conversation headings');
 assert.ok(layer.includes('body.mal-chat-inbox-mode main#v :is(h1,h2,h3,h4)'), 'typography layer should include inbox headings');
 assert.ok(!layer.includes('body.mal-chat-mode main#v .card'), 'shared typography must not alter chat card geometry');
});


test('Découvrir member counter remains aligned and readable as the member count grows', () => {
  const asset = './' + html.match(/malachite-refinement[.]css[?]v=([^\"' ]+)/)?.[0];
  const refinement = read('malachite-refinement.css');
  const layer = refinement.slice(refinement.lastIndexOf('/* Découvrir — compteur de communauté'));
  assert.ok(layer.includes('grid-template-columns:minmax(0,1fr) minmax(96px,max-content)'), 'discovery header must reserve a stable column for the count');
  assert.ok(layer.includes('font-variant-numeric:tabular-nums lining-nums'), 'member totals must use aligned tabular digits');
  assert.ok(layer.includes('white-space:nowrap'), 'large totals must not split across lines');
  assert.ok(layer.includes('@media(max-width:360px)'), 'counter must retain a compact layout on narrow phones');
  assert.ok(!layer.includes('body.mal-chat-mode main#v .mal-discover-member-count') && !layer.includes('body.mal-chat-inbox-mode main#v .mal-discover-member-count'), 'counter refinement must remain scoped to Découvrir');
  assert.ok(html.includes(asset));
  assert.equal(worker.split(asset).length - 1, 2);
});

test('Découvrir profile cards use a compact responsive editorial layout without changing profile actions', () => {
  const asset = './' + html.match(/malachite-refinement[.]css[?]v=([^\"' ]+)/)?.[0];
  const refinement = read('malachite-refinement.css');
  const layer = refinement.slice(refinement.lastIndexOf('/* Découvrir — cartes de profils compactes'));
  assert.ok(layer.includes('flex:0 0 clamp(218px,68vw,252px)'), 'profile cards must be smaller than the previous 290px cards');
  assert.ok(layer.includes('height:184px'), 'compact base photo height must remain as a safe fallback');
  assert.ok(refinement.includes('Découvrir — les portraits deviennent le point focal des cartes.'), 'portrait emphasis layer must be present');
  assert.ok(refinement.includes('height:clamp(236px,72vw,270px)'), 'profile photos must be prominent on mobile');
  assert.ok(refinement.includes('object-fit:cover!important'), 'Discover profile photos must fill the uniform Discover photo frame');
  assert.ok(refinement.includes('filter:saturate(1.06) contrast(1.035)!important'), 'profile portraits must remain vivid and clear');
  assert.ok(layer.includes('font-size:15px'), 'profile names must have a refined hierarchy');
  assert.ok(layer.includes('min-height:34px'), 'profile actions must remain comfortably tappable');
  assert.ok(layer.includes('@media(max-width:420px)'), 'profile cards must adapt to narrow phones');
  assert.ok(layer.includes('body:not(.mal-chat-mode):not(.mal-chat-inbox-mode)'), 'profile styling must remain outside chat modes');
  assert.ok(appCore.includes('function discoverCard(p)') && appCore.includes('talk('), 'profile rendering and message action must remain in the renderer');
  assert.ok(html.includes(asset));
  assert.ok(worker.includes(asset));
});


test('public first impression explains the integrated social universe without imitating other apps', () => {
  const features = ['Découvrir', 'Match', 'Stories & moments', 'Communautés', 'Messages & appels', 'Business'];
  for (const feature of features) {
    assert.ok(html.includes('>' + feature + '</b>'), 'first public paint must explain ' + feature);
    assert.ok(appCore.includes('>' + feature + '</b>'), 'interactive landing must explain ' + feature);
  }
  assert.ok(html.includes('Un univers, plusieurs façons de se connecter.'), 'public introduction must present one coherent universe');
  assert.ok(appCore.includes('Rencontre de nouvelles personnes, partage des moments'), 'interactive introduction must explain the blended social experience');
});

test('install prompt is shown once and stays hidden in installed PWA mode', () => {
  assert.ok(html.includes('id="mal-install-banner-memory"'), 'first HTML response must suppress an already handled install prompt');
  assert.ok(html.includes("localStorage.getItem('mal-install-banner-handled:v1')==='1"), 'install choice must persist between visits');
  assert.ok(appCore.includes('malInstallIsStandalone()'), 'standalone PWA launch must not show the install banner');
  assert.ok(appCore.includes("window.addEventListener('appinstalled'"), 'successful installation must permanently dismiss the prompt on this device');
});

test('member notification prompt choice is remembered and remains editable in settings', () => {
  const uxKey = './malachite-user-experience.js?v=20261228-notification-choice-v7';
  const experience = read('malachite-user-experience.js');
  assert.ok(html.includes(uxKey), 'HTML missing current member notification preference module');
  assert.ok(worker.includes(uxKey), 'service worker missing current member notification preference module');
  assert.ok(appCore.includes('malMessagePushPromptHandledForCurrentUser'), 'Messages must not repeat a prompt after the member has made a choice');
  assert.ok(appCore.includes('malDismissMessagePushPromptFromChat'), 'Members must be able to dismiss the prompt and change preferences later in settings');
  assert.ok(experience.includes('mal-message-push-prompt-handled:'), 'notification prompt choice must be scoped to the member on this device');
});

test('Story reaction notifications deep-link from Push and inbox to the exact active Story', () => {
  const stories = read('malachite-stories.js');
  const experience = read('malachite-user-experience.js');
  assert.ok(stories.includes('window.malStoriesOpenStoryById=async function(storyId)'), 'Story module must expose a guarded viewer opener');
  assert.ok(stories.includes("url.searchParams.get('open_story')"), 'Story module must consume the Push deep-link after authentication');
  assert.ok(experience.includes("row.action_type === 'story' && row.action_id"), 'notification inbox must open the linked Story');
  assert.ok(worker.includes('action_type: data.action_type || null') && worker.includes('action_id: data.action_id || null'), 'service worker must preserve Story action data');
});


test('national RDC location catalog loads before app-core and is cached for installed clients', () => {
  const key = './malachite-locations.js?v=20261228-drc-location-catalog-v2';
  const catalog = read('malachite-locations.js');
  assert.ok(html.includes(key), 'HTML must preload the national location catalog');
  assert.ok(worker.includes(key), 'both service-worker shells must cache the national location catalog');
  assert.ok(worker.includes('malachite-static-v500'), 'the PWA cache must be invalidated for the new location asset');
  const groupJs = './malachite-groups.js?v=20261228-groups-v8';
  const groupCss = './malachite-groups.css?v=20261228-groups-v4';
  const callsJs = './calls.js?v=20261228-group-call-sdk-bridge-v1';
  for (const asset of [groupJs, groupCss, callsJs]) {
    assert.ok(html.includes(asset), 'HTML missing ' + asset);
    assert.ok(worker.includes(asset), 'service worker missing ' + asset);
  }
  assert.ok(read('malachite-groups.js').includes('start_chat_group_call'), 'group call controls must use the isolated group-call RPC');
  assert.ok(read('calls.js').includes('malLoadJaasSdkForGroup'), 'direct call module must expose only the shared SDK loader to group calls');
  assert.ok(html.includes('locations.onload=loadCore'), 'app-core must wait for the location catalog before initializing');
  assert.ok(catalog.includes('CD10') && catalog.includes('CD92'), 'catalog must include the eastern and western province ranges');
  assert.ok(catalog.includes('CD83-CITY-LUMUMBAVILLE'), 'catalog must include Lumumbaville in Sankuru');
  assert.ok(catalog.includes('function areaName(id)') && catalog.includes('function findProvinceByName(name)'), 'catalog must expose explicit area and province lookups');
  const catalogData = catalog.match(/var data=(\{[\s\S]*?\});\n function normalize/);
  assert.ok(catalogData, 'catalog data must remain a parseable static object');
  const parsedCatalog = JSON.parse(catalogData[1]);
  assert.equal(parsedCatalog.provinces.length, 26, 'all 26 RDC provinces must be represented');
  assert.equal(parsedCatalog.areas.length, 169, 'all currently verified city/territory options must be represented');
  assert.ok(parsedCatalog.areas.every(area => parsedCatalog.provinces.some(province => province.id === area.provinceId)), 'every city/territory must belong to a known province');
});
test('member social feed is versioned, secured and mounted on discovery', () => {
  const socialKey = './malachite-social.js?v=20261228-social-feed-v10';
  const socialCssKey = './malachite-social.css?v=20261228-social-feed-v5';
  const social = read('malachite-social.js');
  const migration = read('supabase/migrations/20261228180000_community_social_feed_v1.sql');
  assert.ok(appCore.includes('malSocialFeedMount') && html.includes(socialKey), 'discovery must mount the member social feed after the core loads');
  assert.ok(worker.includes(socialKey) && worker.includes(socialCssKey), 'service worker must cache the social module and its styles');
  assert.ok(social.includes("from('community_posts')") && social.includes("from('community_post_reactions')") && social.includes("from('community_post_comments')"), 'social feed must load posts, reactions and comments from the dedicated schema');
  assert.ok(social.includes("rpc('send_chat_group_message'") && social.includes('community_post=') && social.includes('scrollIntoView'), 'a community post must be shareable to existing groups and open from its shared link');
  assert.ok(social.includes('data-social-story') && social.includes('async function shareToStory(postId)') && social.includes('window.malStoriesOpenComposer(text,file)'), 'community posts must open the Story composer with prefilled text and eligible owned media');
  assert.ok(social.includes('linkedResult=await bounded(c.from(\'community_posts\')') && social.includes('linked.scrollIntoView'), 'shared links must retrieve older posts beyond the first feed page');
  assert.ok(read('malachite-stories.js').includes('function openComposer(initialText,initialFile)') && read('malachite-stories.js').includes('initialStoryText.value=String(initialText).slice(0,400)') && read('malachite-stories.js').includes('transfer.items.add(initialFile)'), 'Story composer must safely accept prefilled post text and media');
  assert.ok(social.includes("storage.from('community-media').upload") && social.includes("storage.from('group-chat-media').upload(path,blob") && social.includes("preload=\"metadata\""), 'social media uploads must use private storage and lazy video metadata loading, with controlled group sharing');
  assert.ok(migration.includes('alter table public.community_posts enable row level security') && migration.includes('community_media_read_allowed') && migration.includes('private.is_suspended'), 'social posts and media must be protected by RLS and suspension checks');
});
