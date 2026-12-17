import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../malachite-avatar-ui.js', import.meta.url), 'utf8');

test('avatar builder messages are accepted only from the active builder iframe', () => {
  assert.match(
    source,
    /event\.origin\s*!==\s*location\.origin\s*\|\|\s*!event\.data\s*\|\|\s*event\.data\.source\s*!==\s*['"]malachite-avatar-builder['"]\s*\|\|\s*!malAvatarPreloadFrame\s*\|\|\s*event\.source\s*!==\s*malAvatarPreloadFrame\.contentWindow/
  );
});

test('closing the avatar builder invalidates its message source', () => {
  assert.match(source, /malAvatarPreloadFrame\s*=\s*null\s*;\s*malAvatarPreloadReady\s*=\s*false/);
});
