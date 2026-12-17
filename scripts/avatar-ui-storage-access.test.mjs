import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const source = readFileSync('malachite-avatar-ui.js', 'utf8');
const start = source.indexOf('var malAvatarStorage = {');
const end = source.indexOf('\n};', start);
assert.ok(start >= 0 && end > start, 'avatar storage adapter must exist');
const adapter = source.slice(start, end + 3);

test('avatar UI routes every localStorage operation through the safe adapter', () => {
  assert.ok(!/(?<!window\.)localStorage\./.test(source));
  assert.ok(source.includes("var malLang=malAvatarStorage.getItem('malachite_lang')||'fr';"));
  assert.ok(source.includes('malAvatarStorage.removeItem(key)'));
  assert.ok(source.includes("malAvatarStorage.setItem('malachite_lang',malLang)"));
});

test('avatar UI initialization and storage operations survive blocked browser storage', () => {
  const context = { window: {} };
  Object.defineProperty(context.window, 'localStorage', {
    get() { throw new DOMException('Storage is blocked', 'SecurityError'); }
  });
  vm.runInNewContext(adapter + '\nglobalThis.result = [malAvatarStorage.getItem("lang"), malAvatarStorage.setItem("lang", "fr"), malAvatarStorage.removeItem("lang")];', context);
  assert.deepEqual(Array.from(context.result), [null, false, false]);
});

test('avatar UI adapter retains normal browser storage behavior', () => {
  const values = new Map();
  const context = { window: { localStorage: {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key)
  } } };
  vm.runInNewContext(adapter + '\nmalAvatarStorage.setItem("lang", "en"); globalThis.result = [malAvatarStorage.getItem("lang"), malAvatarStorage.removeItem("lang"), malAvatarStorage.getItem("lang")];', context);
  assert.deepEqual(Array.from(context.result), ['en', true, null]);
});
