import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const appCore = readFileSync(new URL('../app-core.js', import.meta.url), 'utf8');

test('public member chat uploads use only the production Supabase project', () => {
  assert.ok(
    appCore.includes("var malSupabaseUrl='https://tscsmemsvgacqioncash.supabase.co'"),
    'the public member client must use the production Supabase URL'
  );
  assert.ok(
    appCore.includes("var malSupabaseAnonKey='sb_publishable_XDpqSzsPNeVduv6aGyjuoA_suakeFN0'"),
    'the public member client must use the production publishable key'
  );
  assert.ok(
    !appCore.includes('sbawknyxcjslvhknomkd') && !appCore.includes('sb_publishable_rXT4ztk4NLX-PeK2spwzqg_UcKMnRD5'),
    'the public member app must not embed staging project credentials'
  );
  assert.ok(
    appCore.includes("endpoint:malSupabaseUrl.replace('.supabase.co','.storage.supabase.co')+'/storage/v1/upload/resumable'"),
    'TUS uploads must derive their endpoint from the production project'
  );
  assert.ok(
    appCore.includes("apikey:malSupabaseAnonKey"),
    'TUS uploads must use the same production publishable key as the main client'
  );
  assert.ok(
    !appCore.includes("endpoint:'https://tscsmemsvgacqioncash.storage.supabase.co/storage/v1/upload/resumable'") &&
    !appCore.includes("apikey:'sb_publishable_XDpqSzsPNeVduv6aGyjuoA_suakeFN0'"),
    'TUS upload code must remain project-configurable rather than hardcoding credentials'
  );
});
