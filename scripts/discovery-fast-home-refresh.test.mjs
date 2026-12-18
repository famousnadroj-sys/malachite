import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('app-core.js', 'utf8');
const start = source.indexOf('var discoveryListPromise=');
const end = source.indexOf('// The member profile is the critical path.', start);
assert.ok(start >= 0 && end > start, 'discovery request lifecycle must exist');
const lifecycle = source.slice(start, end);
const catchAt = lifecycle.indexOf('}).catch(function(error)');
assert.ok(catchAt > 0, 'discovery error recovery must exist');
const success = lifecycle.slice(0, catchAt);
const failure = lifecycle.slice(catchAt);

test('fresh discovery results release the cached home before rendering', () => {
  assert.match(success, /if\(me&&me\.id===uid\)malFastHomePending=false;[\s\S]*?draw\(true\)/);
});

test('failed discovery refresh also releases the cached home and exposes recovery UI', () => {
  assert.match(failure, /if\(me&&me\.id===uid\)malFastHomePending=false;[\s\S]*?draw\(true\)/);
});

test('discovery query failures reset pagination state only once', () => {
  const block = source.slice(start, end);
  const failure = block.slice(block.indexOf('if(result.error){'), block.indexOf('}else{'));
  assert.equal((failure.match(/searchLoadError=true/g)||[]).length, 1);
  assert.equal((failure.match(/searchCursor=null/g)||[]).length, 1);
  assert.equal((failure.match(/searchHasMore=false/g)||[]).length, 1);
});
