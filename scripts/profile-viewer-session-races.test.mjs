import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../malachite-premium-profiles.js', import.meta.url), 'utf8');

test('profile viewer invalidates older asynchronous opens', () => {
  assert.match(source, /profileOpenGeneration\s*=\s*0/);
  assert.match(source, /openGeneration\s*=\s*\+\+profileOpenGeneration/);
  assert.match(source, /openGeneration\s*===\s*profileOpenGeneration/);
});

test('profile viewer checks account and request identity after bounded profile reads', () => {
  assert.match(source, /await malRequestResult\(sb\.from\('profiles'\)[\s\S]{0,350}if\s*\(!isCurrentOpen\(\)\)\s*return/);
  assert.match(source, /fresh&&fresh\.error&&malProfileReadShouldRetry\(fresh\.error\)/);
  assert.match(source, /if\s*\(!isCurrentOpen\(\)\)\s*return;[\s\S]{0,180}fresh=await malRequestResult/);
});

test('profile viewer bounds photo loading and updates the open viewer when photos arrive', () => {
  assert.match(source, /var photoTask=Promise\.resolve\(\)\.then\(function\(\)\{return resolveProfilePhotos\(p\)\}\)[\s\S]{0,500}Promise\.race\(\[photoTask,/);
  assert.match(source, /if\(isCurrentOpen\(\)&&activeViewer&&activeViewer\._profile===p\)renderPhoto\(\)/);
  assert.match(source, /window\.setTimeout\(resolve,2500\)/);
});
