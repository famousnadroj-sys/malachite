import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('app-core.js', 'utf8');
const start = source.indexOf('function discoverCard(p){');
const end = source.indexOf('\nfunction home(){', start);
assert.ok(start >= 0 && end > start, 'Découvrir profile-card renderer must exist');
const discoverCard = source.slice(start, end);

test('private profiles never expose their online-presence badge in Découvrir', () => {
  assert.match(discoverCard, /locked=!!p\.profile_private/);
  assert.match(discoverCard, /!locked&&online\(p\)/);
});

test('public profiles retain their online-presence badge in Découvrir', () => {
  assert.match(discoverCard, /!locked&&online\(p\)\?'<i>● En ligne<\/i>'/);
});
