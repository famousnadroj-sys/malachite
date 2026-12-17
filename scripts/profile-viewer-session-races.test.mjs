import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../malachite-premium-profiles.js', import.meta.url), 'utf8');

test('profile viewer invalidates older asynchronous opens', () => {
  assert.match(source, /profileOpenGeneration\s*=\s*0/);
  assert.match(source, /openGeneration\s*=\s*\+\+profileOpenGeneration/);
  assert.match(source, /openGeneration\s*===\s*profileOpenGeneration/);
});

test('profile viewer checks account and request identity after asynchronous reads', () => {
  assert.match(source, /await malRequestResult\(sb\.from\('profiles'\)[\s\S]{0,350}if\s*\(!isCurrentOpen\(\)\)\s*return/);
  assert.match(source, /await resolveProfilePhotos\(p\);\s*if\s*\(!isCurrentOpen\(\)\)\s*return/);
  assert.match(source, /if\s*\(!isCurrentOpen\(\)\)\s*return;\s*if\s*\(!p\)/);
});
