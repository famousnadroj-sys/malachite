import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migration = readFileSync("supabase/migrations/20261227220000_business_public_visibility_requires_verification.sql", "utf8");
const businessClient = readFileSync("malachite-business.js", "utf8");
const businessCss = readFileSync("malachite-business.css", "utf8");

test("public Business discovery is restricted to active, paid and verified accounts", () => {
  assert.match(migration, /private\.business_is_publicly_verified/);
  assert.match(migration, /verification_status = 'verified'/);
  assert.match(migration, /not private\.is_suspended\(b\.owner_id\)/);
  for (const policy of [
    "business_accounts_anon_active",
    "business_accounts_authenticated_active_or_owner",
    "business_profiles_anon_active",
    "business_profiles_authenticated_active_or_owner",
    "business_catalog_anon_active",
    "business_catalog_authenticated_read",
    "business_posts_anon_published",
    "business_posts_authenticated_published_or_owner",
    "business_stories_anon_active",
    "business_stories_authenticated_active_or_owner"
  ]) assert.ok(migration.includes(policy), "missing verified visibility policy: " + policy);
});

test("owners keep private workspace access while public media and customer actions require verification", () => {
  assert.match(migration, /owner_id = \(select auth\.uid\(\)\)/);
  assert.match(migration, /business_media_profile_read/);
  assert.match(migration, /business_media_published_read/);
  assert.match(migration, /business customers start conversation/);
  assert.match(migration, /business conversation participants send/);
  assert.match(migration, /business story reactions own insert/);
  assert.match(migration, /business story views own insert/);
  assert.match(businessClient, /business_accounts\.verification_status","verified"/);
});

test("owners see a calm pending-verification notice while their unverified storefront remains private", () => {
  assert.match(businessClient, /mb-verification-pending/);
  assert.match(businessClient, /Votre vitrine reste privée/);
  assert.match(businessClient, /!mbFounderDemo&&a\.verification_status!=="verified"/);
  assert.match(businessCss, /\.mb-verification-note/);
  assert.match(businessCss, /\.mb-verification-pending/);
});
