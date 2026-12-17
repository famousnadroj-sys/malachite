import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync('app-core.js', 'utf8');
const callSource = readFileSync('calls.js', 'utf8');

test('conversation image and document signing requests always have bounded waits', () => {
  const start = source.indexOf('async function resolveMessagesMedia(rows)');
  const end = source.indexOf('\nfunction patchMessageMedia', start);
  assert.ok(start >= 0 && end > start);
  const block = source.slice(start, end);
  assert.match(block, /malBoundedRequest\(sb\.storage\.from\(bucket\)\.createSignedUrls\(paths,3600\),10000,'Signature des médias de la conversation'\)/);
  assert.match(block, /malBoundedRequest\(sb\.storage\.from\(bucket\)\.createSignedUrls\(docPaths,3600,\{download:true\}\),10000,'Préparation du téléchargement du document'\)/);
  assert.doesNotMatch(block, /await sb\.storage\.from\(bucket\)\.createSignedUrls/);
});

test('avatar signed URL renewal cannot wait forever', () => {
  const start = source.indexOf('async function signedUrl(bucket,path,download)');
  const end = source.indexOf('\nasync function malRefreshAvatar', start);
  assert.ok(start >= 0 && end > start);
  assert.match(source.slice(start, end), /await malBoundedRequest\(request,10000,'Renouvellement du lien de la photo'\)/);
});

test('the shared request timeout rejects stalled storage work and aborts when supported', async () => {
  const start = source.indexOf('function malBoundedRequest(');
  const end = source.indexOf('\nfunction malRequestResult', start);
  assert.ok(start >= 0 && end > start);
  const sandbox = {
    window: { setTimeout, clearTimeout },
    AbortController,
    Promise
  };
  runInNewContext(source.slice(start, end) + '\nthis.runBounded = malBoundedRequest;', sandbox);
  let aborted = false;
  const stalledQuery = {
    abortSignal(signal) {
      signal.addEventListener('abort', () => { aborted = true; });
      return new Promise(() => {});
    }
  };
  await assert.rejects(sandbox.runBounded(stalledQuery, 5, 'Test signature'), /Test signature a expiré/);
  assert.equal(aborted, true);
});

test('call profile photo signing uses the shared bounded request helper', () => {
  const start = callSource.indexOf('async function resolveProfilesPhotosFast(list)');
  const end = callSource.indexOf('\n async function resolveProfilePhotosFast', start);
  assert.ok(start >= 0 && end > start);
  const block = callSource.slice(start, end);
  assert.match(block, /window\.malBoundedRequest\(sb\.storage\.from\(bucket\)\.createSignedUrls\(batch,3600\),10000,'Signature des photos des appels'\)/);
  assert.doesNotMatch(block, /await sb\.storage\.from\(bucket\)\.createSignedUrls/);
});
