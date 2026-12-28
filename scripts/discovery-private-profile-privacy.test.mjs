import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const core = readFileSync('app-core.js', 'utf8');
const premium = readFileSync('malachite-premium-profiles.js', 'utf8');

const avatarStart = core.indexOf('function av(p){');
const cardStart = core.indexOf('function card(p){');
const cardEnd = core.indexOf('\nasync function rep', cardStart);
const discoverStart = core.indexOf('function discoverCard(p){');
const discoverEnd = core.indexOf('\nfunction home(){', discoverStart);
assert.ok(avatarStart >= 0 && cardStart > avatarStart, 'avatar and card renderers must exist');
assert.ok(cardEnd > cardStart && discoverEnd > discoverStart, 'profile card renderers must exist');
const avatar = core.slice(avatarStart, cardStart);
const card = core.slice(cardStart, cardEnd);
const discover = core.slice(discoverStart, discoverEnd);

test('private profiles never expose online presence in Découvrir', () => {
  assert.match(discover, /locked=!!p\.profile_private/);
  assert.match(discover, /!locked&&online\(p\)/);
});

test('private profiles do not render cached photos or image avatars in profile cards', () => {
  assert.match(avatar, /privateProfile=!!\(p&&p\.profile_private\)/);
  assert.match(avatar, /u=privateProfile\?null/);
  assert.match(avatar, /a=privateProfile\?null/);
  assert.match(card, /locked=!!p\.profile_private,photos=locked\?\[\]/);
  assert.match(card, /var cover=!locked&&p\.avatar/);
  assert.match(discover, /photos=locked\?\[\]/);
  assert.match(discover, /avatarCover=!locked/);
  assert.match(discover, /coverContent=locked\?/);
});

test('private profile viewer clears stale signed photo URLs and avatars before rendering', () => {
  const viewerStart = premium.indexOf('window.malOpenProfile=async function');
  const privateStart = premium.indexOf('if(p.profile_private){', viewerStart);
  const privateEnd = premium.indexOf('var photos=(p.photoUrls||[]).filter(Boolean);', privateStart);
  assert.ok(viewerStart >= 0 && privateStart > viewerStart && privateEnd > privateStart, 'private viewer branch must exist');
  const privateBranch = premium.slice(privateStart, privateEnd);
  assert.match(privateBranch, /p=Object\.assign\(\{\},p,\{photoUrls:\[\],photos:\[\],avatar:\{\}\}\)/);
});

test('private profiles skip signed-photo resolution before the private viewer renders', () => {
  const viewerStart = premium.indexOf('window.malOpenProfile=async function');
  const privateClear = premium.indexOf('if(p&&p.profile_private)p=Object.assign', viewerStart);
  const photoResolve = premium.indexOf('if(p&&!p.profile_private&&typeof resolveProfilePhotos', viewerStart);
  const privateBranch = premium.indexOf('if(p.profile_private){', viewerStart);
  assert.ok(viewerStart >= 0 && privateClear > viewerStart, 'private data must be cleared before photo processing');
  assert.ok(photoResolve > privateClear && privateBranch > photoResolve, 'private profiles must skip photo signing before the private viewer renders');
  assert.match(premium.slice(photoResolve, privateBranch), /!p\.profile_private/);
});

test('profile search filters and paginates on Supabase instead of scanning only the loaded profile cache', () => {
  const start = core.indexOf('function malSearchBuildQuery(cursor,phase,pageLimit){');
  const end = core.indexOf('\nfunction malRenderSearchResults', start);
  assert.ok(start >= 0 && end > start, 'server-side search query builder must exist');
  const query = core.slice(start, end);
  for (const marker of [
    "sb.from('profiles').select(",
    ".neq('id',uid)",
    "query.ilike('profession'",
    "query.ilike('ville'",
    "query.contains('interets',Q.ints)",
    "query.not('photos','eq','{}')",
    "query.in('id',liveIds)",
    "query.in('id',verifiedIds)",
    "query.order('created_at'",
    ".order('id'",
    ".limit(pageLimit||60)"
  ]) assert.ok(query.includes(marker), 'server-side search must include ' + marker);
  assert.match(query, /query\.or\('username\.ilike\.%'/);
  assert.match(query, /query\.or\('bio\.ilike\.%'/);
  const loaderStart = core.indexOf('async function loadMoreSearchProfiles(reset){');
  const loaderEnd = core.indexOf('\nfunction row(p)', loaderStart);
  assert.ok(loaderStart >= 0 && loaderEnd > loaderStart, 'server search pagination must exist');
  const loader = core.slice(loaderStart, loaderEnd);
  assert.match(loader, /malSearchBuildQuery\(cursor,phase,pageLimit\)/);
  assert.match(loader, /malRequestResult\(query,10000,'Recherche des profils'\)/);
  assert.match(loader, /navGeneration!==malNavigationGeneration/);
  assert.match(loader, /seq!==malSearchSeq/);
  assert.match(loader, /resolveProfilePhotosBatch\(fresh\)/);
});

test('private, blocked and suspended profiles remain excluded from server search results', () => {
  const start = core.indexOf('function malRenderSearchResults(showLoading){');
  const end = core.indexOf('\nfunction res(){', start);
  assert.ok(start >= 0 && end > start, 'search results renderer must exist');
  const renderer = core.slice(start, end);
  assert.match(renderer, /!p\.profile_private/);
  assert.match(renderer, /blocked\.indexOf\(p\.id\)<0/);
  const policy = core.indexOf("sb.from('profiles').select(");
  assert.ok(policy >= 0, 'search must query profiles through the authenticated Supabase client and existing RLS');
});


test('Découvrir stays a six-profile preview and offers a separate full-community search', () => {
  const start = core.indexOf('function home(){');
  const end = core.indexOf('\nfunction matchPage(){', start);
  assert.ok(start >= 0 && end > start, 'Découvrir home renderer must exist');
  const home = core.slice(start, end);
  assert.match(home, /o\.slice\(0,6\)/);
  assert.match(home, /Quelques profils à découvrir/);
  assert.match(home, /Voir tous les profils/);
  assert.match(home, /onclick="qreset\(\)"/);
  assert.match(home, /mal-discover-all/);
  assert.match(core, /mal-discover-preview-grid/);
});

test('profile search keeps a simple main field with optional advanced filters and live server results', () => {
  const searchStart = core.indexOf('function search(){');
  const searchEnd = core.indexOf('\nfunction fqr(){', searchStart);
  assert.ok(searchStart >= 0 && searchEnd > searchStart, 'search view must exist');
  const search = core.slice(searchStart, searchEnd);
  assert.match(search, /id="qt"/);
  assert.match(search, /placeholder="Nom, ville, commune, métier, passion/);
  assert.match(search, /malToggleSearchFilters\(\)/);
  assert.match(search, /aria-expanded=/);
  assert.match(core, /function malToggleSearchFilters\(\)/);
  assert.match(core, /function fqr\(\)[\s\S]*?ml-search-quick[\s\S]*?malSearchAdvanced/);
  assert.match(core, /function malSearchBuildQuery\(cursor,phase,pageLimit\)/);
  assert.match(core, /async function loadMoreSearchProfiles\(reset\)/);
});

test('Découvrir feed is fetched from Supabase in locality-first buckets, not sorted only after a global limit', () => {
  const start = core.indexOf('var selfProfilePromise=');
  const end = core.indexOf('// The member profile is the critical path.', start);
  assert.ok(start >= 0 && end > start, 'discovery feed lifecycle must exist');
  const feed = core.slice(start, end);
  assert.match(feed, /eq\('ville',city\)\.eq\('commune',commune\)/);
  assert.match(feed, /eq\('ville',city\)/);
  assert.match(feed, /ville\.neq\.'\+city\+',ville\.is\.null/);
  assert.match(feed, /bucketIndex<jobs\.length&&rows\.length<60/);
  assert.match(feed, /jobs\[bucketIndex\]\(60-rows\.length\)/);
  assert.match(feed, /seen\[profile\.id\]/);
  assert.match(feed, /slice\(0,60\)/);
  assert.match(feed, /if\(bucket&&bucket\.error\)return retryProfileQuery\(function\(\)\{return ordered\(base\(\)\)\},5500\)/);
});

test('full-community search paginates through local area, province, then other provinces without dropping members', () => {
  const start = core.indexOf('function malSearchBuildQuery(cursor,phase,pageLimit){');
  const end = core.indexOf('\nfunction malRenderSearchResults', start);
  assert.ok(start >= 0 && end > start, 'locality-aware search query builder must exist');
  const query = core.slice(start, end);
  assert.ok(query.includes("if(localPriority&&phase===0){if(ownArea){query=query.eq('location_area_id',ownArea);if(ownCommune)query=query.eq('commune',ownCommune)}else if(ownProvince)query=query.eq('province_id',ownProvince);else if(ownCity){query=query.eq('ville',ownCity);if(ownCommune)query=query.eq('commune',ownCommune)}}"));
  assert.ok(query.includes("else if(localPriority&&phase===1){if(ownProvince&&ownArea)query=query.eq('province_id',ownProvince).or('location_area_id.neq.'+ownArea+',location_area_id.is.null');else if(ownCity&&ownCommune)query=query.eq('ville',ownCity).or('commune.neq.'+ownCommune+',commune.is.null');}"));
  assert.ok(query.includes("else if(localPriority&&phase===2){if(ownProvince)query=query.or('province_id.neq.'+ownProvince+',province_id.is.null');else if(ownCity)query=query.or('ville.neq.'+ownCity+',ville.is.null');}"));
  assert.ok(query.includes("var localPriority=!!((ownProvince||ownCity)&&!Q.province_id&&!Q.location_area_id&&!Q.city&&!Q.area&&!Q.c);"));
  const loaderStart = core.indexOf('async function loadMoreSearchProfiles(reset){');
  const loaderEnd = core.indexOf('\nfunction row(p)', loaderStart);
  const loader = core.slice(loaderStart, loaderEnd);
  assert.match(loader, /while\(rounds<3&&fresh\.length<60&&malSearchPhase<=2\)/);
  assert.match(loader, /pageLimit=60-fresh\.length/);
  assert.match(loader, /incoming\.length<pageLimit/);
  assert.match(loader, /malSearchPhaseCursors\[phase\]/);
  assert.match(loader, /malSearchPhase\+\+/);
  assert.match(loader, /phase===1&&!malSearchSafeTerm\(mine&&mine\.commune\)/);
  assert.match(loader, /malSearchHasMore=false/);
});
