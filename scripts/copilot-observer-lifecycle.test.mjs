import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('malachite-copilots.js', 'utf8');

test('replacing the AI metrics panel disconnects its previous observer', () => {
  assert.match(source, /var metricsObserver = null;/);
  assert.match(source, /if \\(metricsObserver\\) metricsObserver\\.disconnect\\(\\);/);
  assert.match(source, /metricsObserver = new MutationObserver\\(pulse\\);/);
  assert.match(source, /if \\(target !== observedMetrics\\)/);
});

test('removing the AI metrics panel also releases the detached panel observer', () => {
  const block = source.slice(source.indexOf('var observedMetrics = null;'), source.indexOf('}).observe(document.body', source.indexOf('var observedMetrics = null;')));
  assert.match(block, /if \\(metricsObserver\\) metricsObserver\\.disconnect\\(\\);/);
  assert.match(block, /metricsObserver = null;/);
  assert.match(block, /observedMetrics = target;/);
  assert.match(block, /if \\(target\\) \\{/);
});
