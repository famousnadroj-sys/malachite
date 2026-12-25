import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const appCore = readFileSync(new URL('../app-core.js', import.meta.url), 'utf8');

test('resumable chat uploads follow the same selected Supabase project as the main client', () => {
  assert.ok(
    appCore.includes("var malSupabaseUrl=malCallPreviewHost?'https://sbawknyxcjslvhknomkd.supabase.co':'https://tscsmemsvgacqioncash.supabase.co'"),
    'the selected Supabase URL must distinguish staging preview from production'
  );
  assert.ok(
    appCore.includes("var malSupabaseAnonKey=malCallPreviewHost?'sb_publishable_rXT4ztk4NLX-PeK2spwzqg_UcKMnRD5':'sb_publishable_XDpqSzsPNeVduv6aGyjuoA_suakeFN0'"),
    'the publishable key must be selected alongside the project URL'
  );
  assert.ok(
    appCore.includes("endpoint:malSupabaseUrl.replace('.supabase.co','.storage.supabase.co')+'/storage/v1/upload/resumable'"),
    'TUS uploads must derive their endpoint from the selected project'
  );
  assert.ok(
    appCore.includes("apikey:malSupabaseAnonKey"),
    'TUS uploads must use the selected project publishable key'
  );
  assert.ok(
    !appCore.includes("endpoint:'https://tscsmemsvgacqioncash.storage.supabase.co/storage/v1/upload/resumable'"),
    'TUS uploads must not hardcode the production storage endpoint'
  );
  assert.ok(
    !appCore.includes("apikey:'sb_publishable_XDpqSzsPNeVduv6aGyjuoA_suakeFN0'"),
    'TUS uploads must not hardcode the production publishable key'
  );
});
