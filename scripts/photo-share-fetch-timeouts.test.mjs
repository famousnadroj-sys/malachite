import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync('app-core.js', 'utf8');

test('photo download and share use bounded fetches and reject failed HTTP responses', () => {
  const start = source.indexOf("function malBoundedFetch(url,timeoutMs,label)");
  const end = source.indexOf("\nfunction malRequestResult", start);
  assert.ok(start >= 0 && end > start);
  const helper = source.slice(start, end);
  assert.match(helper, /controller\.abort\(\)/);
  assert.match(helper, /!response\|\|!response\.ok/);
  const handlersStart = source.indexOf("$('lsv').onclick");
  const handlersEnd = source.indexOf("\nfunction fxl()", handlersStart);
  assert.ok(handlersStart >= 0 && handlersEnd > handlersStart);
  const handlers = source.slice(handlersStart, handlersEnd);
  assert.equal((handlers.match(/malBoundedFetch\(u,12000/g) || []).length, 2);
  assert.doesNotMatch(handlers, /await fetch\(u\)/);
});

test('a stalled photo fetch aborts and releases its timeout', async () => {
  const start = source.indexOf("function malBoundedFetch(url,timeoutMs,label)");
  const end = source.indexOf("\nfunction malRequestResult", start);
  const sandbox = {
    AbortController,
    Promise,
    window: { setTimeout, clearTimeout },
    fetch(_url, options) {
      options.signal.addEventListener('abort', () => { sandbox.aborted = true; });
      return new Promise(() => {});
    },
    aborted: false
  };
  runInNewContext(source.slice(start, end) + "\nthis.runBounded = malBoundedFetch;", sandbox);
  await assert.rejects(sandbox.runBounded("https://images.example/photo.jpg", 5, "Photo"), /Photo a expiré/);
  assert.equal(sandbox.aborted, true);
});

test('photo fetch rejects HTTP errors and returns the response blob on success', async () => {
  const start = source.indexOf("function malBoundedFetch(url,timeoutMs,label)");
  const end = source.indexOf("\nfunction malRequestResult", start);
  const helper = source.slice(start, end);
  const failed = { AbortController, Promise, window: { setTimeout, clearTimeout }, fetch: async () => ({ok:false,status:404}) };
  runInNewContext(helper + "\nthis.runBounded = malBoundedFetch;", failed);
  await assert.rejects(failed.runBounded("https://images.example/missing.jpg", 50, "Photo"), /Photo a échoué/);
  const blob = {size:123};
  const ok = { AbortController, Promise, window: { setTimeout, clearTimeout }, fetch: async () => ({ok:true,blob:async()=>blob}) };
  runInNewContext(helper + "\nthis.runBounded = malBoundedFetch;", ok);
  assert.equal(await ok.runBounded("https://images.example/photo.jpg", 50, "Photo"), blob);
});
