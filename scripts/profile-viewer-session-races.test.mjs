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
  assert.match(source, /if\s*\(!isCurrentOpen\(\)\)\s*return;[\s\S]{0,260}fresh=await malRequestResult/);
});

test('profile viewer renders immediately while photo signing continues in the background', () => {
  const start = source.indexOf("window.malOpenProfile=async function(id,startIndex){");
  const end = source.indexOf("document.addEventListener('click',function(e){", start);
  const viewer = source.slice(start, end);
  assert.match(viewer, /Promise\.resolve\(\)\.then\(function\(\)\{return resolveProfilePhotos\(p\)\}\)/);
  assert.match(viewer, /if\(isCurrentOpen\(\)&&activeViewer&&activeViewer\._profile===p\)renderPhoto\(\)/);
  assert.doesNotMatch(viewer, /await Promise\.race\(\[photoTask/);
  assert.doesNotMatch(viewer, /setTimeout\(resolve,2500\)/);
});
