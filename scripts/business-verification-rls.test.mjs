import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync('supabase/migrations/20261227193324_business_public_visibility_requires_verification.sql', 'utf8');
const visibilityHardening = readFileSync('supabase/migrations/20261227234438_hide_suspended_and_expired_business_owners.sql', 'utf8');

test('public Business visibility requires active, verified, subscribed and non-suspended owners', () => {
  const helper = visibilityHardening.slice(
    visibilityHardening.indexOf('create or replace function private.business_is_publicly_verified'),
    visibilityHardening.indexOf('revoke all on function private.business_is_publicly_verified')
  );
  assert.match(helper, /b\.account_status = 'active'/);
  assert.match(helper, /b\.verification_status = 'verified'/);
  assert.match(helper, /b\.subscription_status = 'active'/);
  assert.match(helper, /b\.subscription_ends_at > pg_catalog\.now\(\)/);
  assert.match(helper, /not private\.is_suspended\(b\.owner_id\)/);
});

test('public Business reads and interactions share the verified-only guard', () => {
  for (const policy of [
    'business_accounts_anon_active',
    'business_profiles_anon_active',
    'business_catalog_anon_active',
    'business_posts_anon_published',
    'business_stories_anon_active',
    'business_post_reactions_anon_published',
    'business comments insert authenticated',
    'business reactions insert own',
    'business follows insert own',
    'business customers start conversation',
    'business conversation participants send',
    'business story reactions own insert',
    'business story views own insert'
  ]) {
    assert.ok(migration.includes(policy), 'Missing verified-only policy: ' + policy);
  }
  assert.ok((migration.match(/private\.business_is_publicly_verified/g) || []).length >= 20);
});

test('pending owners retain private workspace access while public storage reads remain verified-only', () => {
  assert.match(migration, /owner_id = \(select auth\.uid\(\)\)/);
  assert.match(migration, /business_media_profile_read[\s\S]*?private\.business_is_publicly_verified\(b\.id\)/);
  assert.match(migration, /business_media_published_read[\s\S]*?private\.business_is_publicly_verified\(b\.id\)/);
});


const triggerPermissions = readFileSync('supabase/migrations/20261227215706_revoke_client_execute_on_private_trigger_functions.sql', 'utf8');

test('private trigger functions are not directly executable by API client roles', () => {
  for (const fn of [
    'private.notify_admin_new_payment_push()',
    'private.signalement_guard()',
    'private.signalement_log()',
    'private.sync_login_name_from_auth()'
  ]) {
    assert.ok(triggerPermissions.includes('REVOKE ALL ON FUNCTION ' + fn + ' FROM PUBLIC, anon, authenticated;'), 'Missing client privilege revocation: ' + fn);
  }
});


const businessClient = readFileSync('malachite-business.js', 'utf8');

test('Business account switches invalidate older account lookups and clear previous member data', () => {
  assert.match(businessClient, /mbAccountLoadRevision/);
  assert.match(businessClient, /mbAccountLoadingUid/);
  assert.match(businessClient, /if\(revision!==mbAccountLoadRevision\)return null/);
  assert.match(businessClient, /mbState\.posts=\[\];mbState\.stories=\[\];mbState\.catalogItems=\[\]/);
  assert.match(businessClient, /window\.malBusinessAccount=null/);
});

test('Business workspace refreshes cannot write late data into a different account session', () => {
  assert.match(businessClient, /mbBusinessDataRevision/);
  assert.match(businessClient, /var isCurrent=function\(\)/);
  assert.match(businessClient, /if\(!isCurrent\(\)\)return/g);
  assert.match(businessClient, /mbState\.loadedUid===ownerUid/);
  assert.match(businessClient, /mbState\.account\.id===a\.id/);
  assert.match(businessClient, /window\.me\.id===ownerUid/);
});
