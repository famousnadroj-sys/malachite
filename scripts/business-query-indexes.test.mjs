import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migration = readFileSync("supabase/migrations/20261227240000_malachite_staging_query_indexes.sql", "utf8");

test("call session and verified Business discovery queries have focused indexes", () => {
  assert.match(migration, /call_sessions_active_caller_expiry_idx/);
  assert.match(migration, /call_sessions_active_callee_expiry_idx/);
  assert.match(migration, /business_stories_business_expiry_idx/);
  assert.match(migration, /business_accounts_public_verified_expiry_idx/);
  assert.match(migration, /verification_status = 'verified'/);
});
