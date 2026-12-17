import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('share launcher is visible outside chat mode', () => {
  const source = fs.readFileSync('malachite-share.js', 'utf8');
  const rule = source.match(/#mal-share-launcher\{([^}]*)\}/);
  assert.ok(rule, 'share launcher styles exist');
  assert.match(rule[1], /(?:^|;)\s*display\s*:\s*flex\s*(?:;|$)/);
  assert.doesNotMatch(rule[1], /display\s*:\s*none\s*!important/i);
  assert.match(source, /body\.mal-chat-mode #mal-share-launcher\{display:none\}/);
});
