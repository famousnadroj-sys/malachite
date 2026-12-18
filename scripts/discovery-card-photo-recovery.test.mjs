import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('app-core.js', 'utf8');
const start = source.indexOf('function discoverCard(p){');
const end = source.indexOf('\nfunction home(){', start);
assert.ok(start >= 0 && end > start, 'Découvrir profile-card renderer must exist');
const discoverCard = source.slice(start, end);

test('Découvrir profile cards recover expired humanforge avatar URLs', () => {
  assert.match(discoverCard, /avatarCover=!locked&&!!\(p\.avatar&&p\.avatar\.type==='humanforge-3d'&&p\.avatar\.imageUrl\)/);
  assert.match(discoverCard, /malRefreshAvatar\(this,this\.dataset\.profileId\)/);
});

test('Découvrir profile cards renew expired signed profile-photo URLs', () => {
  assert.match(discoverCard, /data-profile-id=/);
  assert.match(discoverCard, /malRefreshProfilePhoto\(this,this\.dataset\.profileId,0\)/);
});

test('Découvrir profile cards retain a safe placeholder when no photo exists', () => {
  assert.match(discoverCard, /mal-discover-avatar/);
  assert.match(discoverCard, /p\.avatar&&p\.avatar\.emoji/);
  assert.match(discoverCard, /p\.prenom\|\|'M'/);
});
