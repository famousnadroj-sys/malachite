import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const source = readFileSync('malachite-user-experience.js', 'utf8');
const start = source.indexOf('var safeLocalStorage = {');
const end = source.indexOf('\n  };', start);
assert.ok(start >= 0 && end > start, 'safe local storage adapter must exist');
const adapter = source.slice(start, end + 5);

test('settings module uses a guarded adapter for every localStorage access', () => {
  assert.doesNotMatch(source, /(?<!window\\.)localStorage\\./);
  assert.match(source, /var soundEnabled = safeLocalStorage\\.getItem/);
  assert.match(source, /safeLocalStorage\\.setItem\\('mal-display-text'/);
  assert.match(source, /safeLocalStorage\\.removeItem\\('mal-reduced-effects'/);
});

test('settings storage reads, writes and removals never throw when browser storage is blocked', () => {
  const context = { window: {} };
  Object.defineProperty(context.window, 'localStorage', {
    get() { throw new DOMException('Storage is blocked', 'SecurityError'); }
  });
  vm.runInNewContext(adapter + '\\nglobalThis.result = [safeLocalStorage.getItem("x"), safeLocalStorage.setItem("x", "1"), safeLocalStorage.removeItem("x")];', context);
  assert.deepEqual(Array.from(context.result), [null, false, false]);
});

test('settings storage adapter preserves normal browser storage behavior', () => {
  const values = new Map();
  const context = { window: { localStorage: {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key)
  } } };
  vm.runInNewContext(adapter + '\\nsafeLocalStorage.setItem("mode", "on"); globalThis.result = [safeLocalStorage.getItem("mode"), safeLocalStorage.removeItem("mode"), safeLocalStorage.getItem("mode")];', context);
  assert.deepEqual(Array.from(context.result), ['on', true, null]);
});
