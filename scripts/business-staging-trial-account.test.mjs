import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const originalMigration = readFileSync("supabase/migrations/20261226101922_mal_business_staging_trial_account.sql", "utf8");
const guardMigration = readFileSync("supabase/migrations/20261227210000_guard_business_trial_rpc_to_staging.sql", "utf8");

test("Business demo account RPC requires the staging-only Vault marker", () => {
  for (const source of [originalMigration, guardMigration]) {
    assert.match(source, /vault\.decrypted_secrets/);
    assert.match(source, /malachite_business_staging_trial_marker/);
    assert.match(source, /decrypted_secret = 'sbawknyxcjslvhknomkd'/);
    assert.match(source, /business_trial_staging_only/);
    assert.match(source, /auth\.uid\(\)/);
    assert.match(source, /interval '30 days'/);
  }
});

test("Business demo account RPC cannot be called anonymously", () => {
  for (const source of [originalMigration, guardMigration]) {
    assert.match(source, /revoke all on function public\.mal_business_create_test_account\(text,text,text\) from public, anon/);
    assert.match(source, /grant execute on function public\.mal_business_create_test_account\(text,text,text\) to authenticated, service_role/);
  }
});
