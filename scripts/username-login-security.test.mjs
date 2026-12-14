import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../supabase/functions/username-login/index.ts", import.meta.url), "utf8");
const migration = readFileSync(new URL("../supabase/migrations/20261214081813_harden_username_login_edge_rate_limits.sql", import.meta.url), "utf8");

test("username login rejects unapproved browser origins and does not emit wildcard CORS", () => {
  assert.match(source, /ALLOWED_ORIGINS\s*=\s*new Set\(/);
  assert.match(source, /if \(origin && !ALLOWED_ORIGINS\.has\(origin\)\)/);
  assert.match(source, /Access-Control-Allow-Origin.*origin/);
  assert.doesNotMatch(source, /Access-Control-Allow-Origin["']?\s*:\s*["']\*["']/);
});

test("username login bounds request size before parsing credentials", () => {
  assert.match(source, /contentLength > 8192/);
  assert.match(source, /readBodyLimited\(req, 8192\)/);
  assert.match(source, /if \(total > maxBytes\)/);
  assert.match(source, /await reader\.cancel\(\)/);
});

test("username availability checks and password attempts share server-side rate limiting", () => {
  assert.match(source, /consume_username_login_attempt/);
  assert.match(source, /p_ip_hash:\s*ipHash/);
  assert.match(source, /p_username_hash:\s*usernameHash/);
  assert.match(source, /allowed !== true/);
});

test("rate limiting is atomic and unavailable to public database roles", () => {
  assert.match(migration, /pg_advisory_xact_lock/);
  assert.match(migration, /v_ip_count >= 40 or v_username_count >= 20/);
  assert.match(migration, /revoke all on function public\.consume_username_login_attempt\(text, text\) from public, anon, authenticated/i);
  assert.match(migration, /grant execute on function public\.consume_username_login_attempt\(text, text\) to service_role/i);
});

const suspensionMigration = readFileSync(new URL("../supabase/migrations/20261214082218_restrict_direct_suspension_status_probe.sql", import.meta.url), "utf8");

test("private suspension state cannot be probed directly by public roles", () => {
  assert.match(suspensionMigration, /revoke execute on function private\.is_suspended\(uuid\) from public, anon, authenticated/i);
});

const retentionMigration = readFileSync(new URL("../supabase/migrations/20261214090009_index_username_login_attempt_cleanup.sql", import.meta.url), "utf8");

test("login attempt cleanup uses an indexed retention timestamp", () => {
  assert.match(retentionMigration, /create index if not exists username_login_attempts_attempted_at_idx\s+on public\.username_login_attempts \(attempted_at\)/i);
});

test("username login trusts only the Cloudflare edge client IP and fails closed when absent", () => {
  assert.match(source, /req\.headers\.get\("cf-connecting-ip"\)\?\.trim\(\)/);
  assert.match(source, /if \(!ip \|\| ip\.length > 256\)/);
  assert.match(source, /sha256\(ip\)/);
  assert.doesNotMatch(source, /x-real-ip|x-forwarded-for/);
});
