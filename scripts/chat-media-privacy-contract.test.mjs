import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migration = readFileSync("supabase/migrations/20261227235604_harden_direct_message_and_chat_media_access.sql", "utf8");
const appCore = readFileSync("app-core.js", "utf8");

test("direct message inserts reject blocked, suspended and missing recipients", () => {
  const policy = migration.slice(
    migration.indexOf('create policy "envoyer un message"'),
    migration.indexOf('drop policy if exists "lire ses messages"')
  );
  assert.match(policy, /de = \(select auth\.uid\(\)\)/);
  assert.match(policy, /not private\.is_blocked_with\(a\)/);
  assert.match(policy, /not private\.is_suspended\(a\)/);
  assert.match(policy, /where p\.id = messages\.a/);
  assert.match(policy, /not private\.is_suspended\(p\.id\)/);
});

test("direct message reads hide conversations involving suspended or blocked accounts", () => {
  const policy = migration.slice(
    migration.indexOf('create policy "lire ses messages"'),
    migration.indexOf('revoke update, delete')
  );
  assert.match(policy, /de = \(select auth\.uid\(\)\) or a = \(select auth\.uid\(\)\)/);
  assert.match(policy, /not private\.is_blocked_with/);
  assert.match(policy, /not private\.is_suspended\(\(select auth\.uid\(\)\)\)/);
  assert.match(policy, /not private\.is_suspended\(\s*case when de/);
});

test("chat media reads require a matching message and the exact sender/recipient path", () => {
  const policy = migration.slice(
    migration.indexOf('create policy "chat-media lire message participants"'),
    migration.indexOf('drop policy if exists "chat-media envoyer"')
  );
  assert.match(policy, /m\.media_url = objects\.name/);
  assert.match(policy, /m\.de = \(select auth\.uid\(\)\) or m\.a = \(select auth\.uid\(\)\)/);
  assert.match(policy, /storage\.foldername\(objects\.name\)\)\[1\] = m\.de::text/);
  assert.match(policy, /storage\.foldername\(objects\.name\)\)\[2\] = m\.a::text/);
  assert.match(policy, /not private\.is_blocked_with/);
  assert.match(policy, /not private\.is_suspended/);
});

test("chat media uploads require a valid active recipient and message writes are append-only for members", () => {
  const policy = migration.slice(
    migration.indexOf('create policy "chat-media envoyer"')
  );
  assert.match(policy, /not private\.blocked_text/);
  assert.match(policy, /where p\.id::text = \(storage\.foldername\(objects\.name\)\)\[2\]/);
  assert.match(policy, /not private\.is_suspended\(p\.id\)/);
  assert.match(migration, /revoke update, delete on table public\.messages from authenticated/i);
  assert.doesNotMatch(appCore, /from\(['"]messages['"]\)\.(?:update|delete)\s*\(/i);
});