import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('malachite-copilots.js', 'utf8');

test('replacing the AI metrics panel disconnects its previous observer', () => {
  assert.ok(source.includes('var metricsObserver = null;'));
  assert.ok(source.includes('if (metricsObserver) metricsObserver.disconnect();'));
  assert.ok(source.includes('metricsObserver = new MutationObserver(pulse);'));
  assert.ok(source.includes('if (target !== observedMetrics)'));
});

test('removing the AI metrics panel also releases the detached panel observer', () => {
  const start = source.indexOf('var observedMetrics = null;');
  const end = source.indexOf('}).observe(document.body', start);
  assert.ok(start >= 0 && end > start, 'metrics panel observer lifecycle must exist');
  const block = source.slice(start, end);
  assert.ok(block.includes('if (metricsObserver) metricsObserver.disconnect();'));
  assert.ok(block.includes('metricsObserver = null;'));
  assert.ok(block.includes('observedMetrics = target;'));
  assert.ok(block.includes('if (target) {'));
});
