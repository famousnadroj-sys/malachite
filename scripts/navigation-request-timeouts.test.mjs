import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync('app-core.js', 'utf8');
const start = source.indexOf('function malBoundedRequest(query,timeoutMs,label){');
const end = source.indexOf('\nfunction malBoundedFetch', start);
assert.ok(start >= 0 && end > start, 'shared bounded request helper must exist before the fetch helper');
const helper = source.slice(start, end).trim();
const makeBounded = (withAbortController = true) => vm.runInNewContext(
  '(' + helper + ')',
  {
    Promise,
    Error,
    AbortController: withAbortController ? AbortController : undefined,
    window: { setTimeout, clearTimeout }
  }
);

test('tab requests time out and abort even when Supabase never settles', async () => {
  const bounded = makeBounded();
  const signals = [];
  const started = Date.now();
  await assert.rejects(
    bounded({
      abortSignal(signal) { signals.push(signal); return this; },
      then() { return new Promise(() => {}); }
    }, 15, 'test'),
    /test.*expiré/i
  );
  assert.ok(Date.now() - started < 1000);
  assert.equal(signals.length, 1);
  assert.equal(signals[0].aborted, true);
});

test('tab requests still time out when AbortController is unavailable', async () => {
  const bounded = makeBounded(false);
  await assert.rejects(
    bounded({ then() { return new Promise(() => {}); } }, 10, 'fallback'),
    /fallback.*expiré/i
  );
});

test('successful requests resolve normally', async () => {
  const bounded = makeBounded();
  const result = await bounded(Promise.resolve({ data: [{ id: 1 }], error: null }), 100, 'test');
  assert.deepEqual(JSON.parse(JSON.stringify(result.data)), [{ id: 1 }]);
  assert.equal(result.error, null);
});

test('all slow tab data paths use bounded requests', () => {
  assert.match(source, /await malBoundedRequest\(query,15000,'Chargement des rendez-vous'\)/);
  assert.match(source, /await malBoundedRequest\(query,7000,'Chargement des avis'\)/);
  assert.match(source, /malBoundedRequest\(sb\.from\('avis_match'\)\.select\('autre,ok'\),8000,'Chargement des réponses Match'\)/);
  assert.match(source, /malRequestResult\(sb\.rpc\('match_like_quota'\),8000,'Chargement du quota Match'\)/);
  assert.match(source, /malRequestResult\(sb\.rpc\('match_received_likes'\),8000,'Chargement des likes reçus'\)/);
  assert.match(source, /malRequestResult\(sb\.rpc\('match_relation_compatible_ids'\),8000,'Vérification des compatibilités'\)/);
  assert.match(source, /malRequestResult\(sb\.from\('paiements'\)[\s\S]*?10000,'Chargement des paiements'\)/);
});

test('Match compatibility data renders without waiting for optional discovery extras', () => {
  const start = source.indexOf("}else if(t==='match'){");
  const end = source.indexOf("}else if(t==='calls'){", start);
  assert.ok(start >= 0 && end > start);
  const matchNavigation = source.slice(start, end);
  assert.match(matchNavigation, /var extrasTask=malLoadDiscoveryExtras\(me\.id\)/);
  assert.match(matchNavigation, /Promise\.allSettled\(\[loadAns\(\),loadMatchData\(\)\]\)\.then\(renderIfCurrent\)/);
  assert.ok(matchNavigation.indexOf('var extrasTask=') < matchNavigation.indexOf('Promise.allSettled'), 'optional extras start independently before critical Match rendering');
});

test('Search filters and paginates the full public profile set on Supabase', () => {
  const queryStart = source.indexOf('function malSearchBuildQuery(cursor,phase,pageLimit){');
  const queryEnd = source.indexOf('\nfunction malRenderSearchResults', queryStart);
  assert.ok(queryStart >= 0 && queryEnd > queryStart);
  const query = source.slice(queryStart, queryEnd);
  for (const marker of [
    "sb.from('profiles').select(",
    ".neq('id',uid)",
    "query.ilike('profession'",
    "query.ilike('ville'",
    "query.order('created_at'",
    ".order('id'",
    ".limit(pageLimit||60)"
  ]) assert.ok(query.includes(marker), 'Server search must include ' + marker);
  assert.match(query, /created_at\.lt\./);
  assert.match(query, /created_at\.is\.null/);
  const loaderStart = source.indexOf('async function loadMoreSearchProfiles(reset){');
  const loaderEnd = source.indexOf('\nfunction row(p)', loaderStart);
  assert.ok(loaderStart >= 0 && loaderEnd > loaderStart);
  const loader = source.slice(loaderStart, loaderEnd);
  for (const marker of [
    'malSearchBuildQuery(cursor,phase,pageLimit)',
    "malRequestResult(query,10000,'Recherche des profils')",
    'malSearchPhaseCursors[phase]={created_at:last.created_at,id:last.id}',
    'incoming.length<pageLimit','malSearchPhase++','malSearchHasMore=true',
    'navGeneration!==malNavigationGeneration',
    'seq!==malSearchSeq'
  ]) assert.ok(loader.includes(marker), 'Search pagination must include ' + marker);
  assert.ok(source.includes('function malRenderSearchResults(showLoading){'));
  assert.ok(source.includes('malSearchDebounce=window.setTimeout'));
  assert.ok(source.includes('malSearchResults.filter(function(p){return p&&!p.profile_private'));
});
test('Messages paginates older conversations and hydrates counterpart profiles outside discovery cache', () => {
  assert.ok(source.includes(".or('de.eq.'+uid+',a.eq.'+uid).order('id',{ascending:false}).limit(200)"));
  const start = source.indexOf('async function loadMoreChatList()');
  const end = source.indexOf('\nasync function insertChatMessage', start);
  assert.ok(start >= 0 && end > start);
  const loader = source.slice(start, end);
  for (const marker of [
    ".lt('id',cursor).order('id',{ascending:false}).limit(200)",
    'chatListHasMore=incoming.length===200',
    'navGeneration!==malNavigationGeneration'
  ]) assert.ok(loader.includes(marker), 'Chat pagination must include ' + marker);
  const hydrateStart = source.indexOf('async function malHydrateChatProfiles');
  const hydrateEnd = source.indexOf('\nasync function loadMoreChatList', hydrateStart);
  assert.ok(hydrateStart >= 0 && hydrateEnd > hydrateStart);
  const hydrate = source.slice(hydrateStart, hydrateEnd);
  assert.ok(hydrate.includes(".in('id',batch)"));
  assert.ok(hydrate.includes('Promise.allSettled'));
  assert.ok(hydrate.includes('profile_private'));
  assert.ok(source.includes('malResetChatListState();malAdminAuthorized=false'));
  assert.ok(source.includes('loadMoreChatList()'));
  assert.ok(source.includes("if(me&&tab==='chat'&&!open)updateChatListVisibility();"));
});

test('discovery extras and signed profile photos cannot wait forever', () => {
  assert.match(source, /malRequestResult\(sb\.rpc\('blocked_user_ids'\),8000,'Chargement des blocages'\)/);
  assert.match(source, /malRequestResult\(sb\.rpc\('my_blocked_profiles'\),8000,'Chargement des profils bloqués'\)/);
  assert.match(source, /malRequestResult\(sb\.rpc\('public_status_badges'\),8000,'Chargement des badges'\)/);
  assert.equal((source.match(/await malBoundedRequest\(sb\.storage\.from\(bucket\)\.createSignedUrls\(paths,3600\),10000,'Signature des photos/g) || []).length, 2);
  assert.doesNotMatch(source, /var taskResults=await Promise\.allSettled\(\[\s*sb\.rpc\('blocked_user_ids'\)/);
});
