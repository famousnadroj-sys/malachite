import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync('malachite-ai.js', 'utf8');

test('every AI Manager action uses a bounded abortable Supabase request', () => {
  assert.match(source, /function malAiInvoke\(body, timeoutMs\)/);
  assert.match(source, /controller\.abort\(\)/);
  assert.match(source, /Promise\.race\(\[Promise\.resolve\(request\), timeout\]\)/);
  assert.match(source, /malAiInvoke\(\{action:"dashboard"\},12000\)/);
  assert.match(source, /malAiInvoke\(\{action:"chat",message:message,history:conversation\},45000\)/);
  assert.match(source, /malAiInvoke\(\{action:"operations"\},15000\)/);
  assert.match(source, /malAiInvoke\(\{action:"review_task",task_id:Number\(taskId\),decision:decision\},15000\)/);
  assert.doesNotMatch(source, /await sb\.functions\.invoke/);
});

test('a stalled AI Manager request aborts and releases its timeout', async () => {
  const start = source.indexOf('function malAiInvoke(body, timeoutMs)');
  const end = source.indexOf('\n  function metric', start);
  assert.ok(start >= 0 && end > start);
  const sandbox = {
    AbortController,
    Promise,
    window: { setTimeout, clearTimeout },
    sb: { functions: { invoke(_name, options) {
      options.signal.addEventListener('abort', () => { sandbox.aborted = true; });
      return new Promise(() => {});
    } } },
    aborted: false
  };
  runInNewContext(source.slice(start, end) + '\nthis.invoke = malAiInvoke;', sandbox);
  await assert.rejects(sandbox.invoke({action:'dashboard'}, 5), /service de gestion ne répond pas/i);
  assert.equal(sandbox.aborted, true);
});

test('operations refresh and task review cannot overlap', () => {
  assert.match(source, /operationsBusy \|\| !root/);
  assert.match(source, /finally \{ operationsBusy=false; \}/);
  assert.match(source, /if \(reviewBusy\) return/);
  assert.match(source, /finally \{ reviewBusy=false; \}/);
});
