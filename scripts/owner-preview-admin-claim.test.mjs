import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migration = readFileSync("supabase/migrations/20261227250000_owner_only_preview_admin_claim.sql", "utf8");
const appCore = readFileSync("app-core.js", "utf8");

test("preview admin bootstrap is staging-only, authenticated, one-time and rate-limited", () => {
  assert.match(migration, /malachite_business_staging_trial_marker/);
  assert.match(migration, /decrypted_secret = 'sbawknyxcjslvhknomkd'/);
  assert.match(migration, /auth\.uid\(\)/);
  assert.match(migration, /private\.admins/);
  assert.match(migration, /preview_admin_claim_already_used/);
  assert.match(migration, /failed_attempts \+ 1 >= 5/);
  assert.match(migration, /30 minutes/);
  assert.match(migration, /grant execute on function public\.mal_preview_claim_admin\(text\) to authenticated/);
  assert.match(migration, /revoke all on function public\.mal_preview_claim_admin\(text\) from public, anon/);
});

test("owner claim UI is limited to the Vercel preview and refreshes server-verified admin access", () => {
  assert.match(appCore, /malIsOwnerPreviewHost/);
  assert.match(appCore, /mal_preview_claim_admin/);
  assert.match(appCore, /Activer l’accès propriétaire/);
  assert.match(appCore, /await malCheckAdminAccess\(\)/);
});
