import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync('app-core.js', 'utf8');
const start = source.indexOf('function malCanRecoverSignupProfileAfterReadError(user){');
const end = source.indexOf('\nasync function ensureSignupProfile', start);
assert.ok(start >= 0 && end > start, 'signup profile recovery guard must exist');
const helper = source.slice(start, end);
const context = { Number };
vm.runInNewContext(helper + '\nthis.canRecover=malCanRecoverSignupProfileAfterReadError;', context);

test('signup profile recovery requires consent, name and valid adult age', () => {
  assert.equal(context.canRecover({ user_metadata: { malachite_consent: true, prenom: 'Mina', age: 24 } }), true);
  assert.equal(context.canRecover({ user_metadata: { malachite_consent: true, prenom: 'Mina', age: '24' } }), true);
  assert.equal(context.canRecover({ user_metadata: { malachite_consent: false, prenom: 'Mina', age: 24 } }), false);
  assert.equal(context.canRecover({ user_metadata: { malachite_consent: true, prenom: ' ', age: 24 } }), false);
  assert.equal(context.canRecover({ user_metadata: { malachite_consent: true, prenom: 'Mina', age: 17 } }), false);
  assert.equal(context.canRecover({ user_metadata: { malachite_consent: true, prenom: 'Mina', age: 101 } }), false);
  assert.equal(context.canRecover({ user_metadata: { prenom: 'Mina', age: 24 } }), false);
});

test('profile read failure no longer blocks eligible signup recovery', () => {
  const guardStart = source.indexOf('else if(self.error){');
  const guardEnd = source.indexOf('// Reconcile the member', guardStart);
  assert.ok(guardStart >= 0 && guardEnd > guardStart, 'personal profile read failure guard must exist');
  const guard = source.slice(guardStart, guardEnd);
  assert.match(guard, /malCanRecoverSignupProfileAfterReadError\(me\)/);
  assert.match(guard, /tentative de récupération sécurisée du profil initial/);
  assert.match(guard, /return;/);
  assert.match(source.slice(guardEnd), /created=await ensureSignupProfile\(me,signupMeta\)/);
});
