import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../i18n.js', import.meta.url), 'utf8');

test('translation language lookup falls back to French when localStorage is blocked', () => {
  const start = source.indexOf('function current()');
  const end = source.indexOf('\n', start);
  const currentSource = source.slice(start, end);
  const context = { window: {}, localStorage: { getItem() { throw new Error('SecurityError'); } } };
  vm.runInNewContext(currentSource + '\nresult=current();', context);
  assert.equal(context.result, 'fr');
});

test('explicit app language takes precedence without touching localStorage', () => {
  const start = source.indexOf('function current()');
  const end = source.indexOf('\n', start);
  const currentSource = source.slice(start, end);
  const context = { window: { malLang: 'en' }, localStorage: { getItem() { throw new Error('should not be read'); } } };
  vm.runInNewContext(currentSource + '\nresult=current();', context);
  assert.equal(context.result, 'en');
});
