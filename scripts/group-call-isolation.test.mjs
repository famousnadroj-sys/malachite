import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const directCalls = readFileSync('calls.js', 'utf8');
const groups = readFileSync('malachite-groups.js', 'utf8');
const migration = readFileSync('supabase/migrations/20261228150000_group_call_sessions_isolated_from_direct_calls.sql', 'utf8');
const invitationHardening = readFileSync('supabase/migrations/20261228153000_harden_group_call_invitation_and_owner_exit.sql', 'utf8');
const entitlementHardening = readFileSync('supabase/migrations/20261228154500_harden_group_call_entitlement_and_session_rules.sql', 'utf8');
const token = readFileSync('supabase/functions/malachite-jaas-group-token/index.ts', 'utf8');
const invitations = readFileSync('supabase/migrations/20261228160000_notify_group_call_invites.sql', 'utf8');

test('group call persistence is separate and does not alter direct call sessions', () => {
  assert.match(migration, /create table if not exists public\.chat_group_call_sessions/);
  assert.match(migration, /create table if not exists public\.chat_group_call_participants/);
  assert.doesNotMatch(migration, /alter table public\.call_sessions|update public\.call_sessions|delete from public\.call_sessions|drop table public\.call_sessions/i);
  assert.match(directCalls, /rpc\('start_call_session'/);
  assert.match(directCalls, /window\.malIsGroupCallActive/);
  assert.doesNotMatch(directCalls, /start_chat_group_call|join_chat_group_call|group_call_token_eligible/);
});

test('group call RPCs require active group membership and reject suspended accounts', () => {
  const start = migration.slice(migration.indexOf('function public.start_chat_group_call'), migration.indexOf('create or replace function public.join_chat_group_call'));
  const join = migration.slice(migration.indexOf('function public.join_chat_group_call'), migration.indexOf('create or replace function public.leave_chat_group_call'));
  assert.match(start, /private\.is_suspended\(v_uid\)/);
  assert.match(start, /private\.is_active_chat_group_member\(p_group_id,v_uid\)/);
  assert.match(start, /pg_advisory_xact_lock/);
  assert.match(migration, /chat_group_call_one_active_per_group/);
  assert.match(join, /private\.is_suspended\(v_uid\)/);
  assert.match(join, /private\.is_active_chat_group_member\(v_session\.group_id,v_uid\)/);
  assert.match(invitationHardening, /group_call_invitation_required/);
  assert.match(invitationHardening, /v_session\.creator_id=v_uid/);
  assert.match(entitlementHardening, /public\.call_provider_is_enabled\(\)/);
  assert.match(entitlementHardening, /call_entitlement_required/);
  assert.match(entitlementHardening, /p\.offre='Appels'/);
  assert.match(entitlementHardening, /s\.premium_until>now\(\)/);
  assert.match(invitations, /user_notifications/);
  assert.match(invitations, /'group_invitation'/);
  assert.match(invitations, /'group',p_group_id::text/);
});

test('group JaaS tokens are issued only to joined active group-call participants', () => {
  assert.match(token, /group_call_token_eligible/);
  assert.match(token, /PREVIEW_ORIGINS/);
  assert.match(token, /malachite-call-preview-git-stabilisation-2027-00cbcc-malachite4\.vercel\.app/);
  assert.match(token, /isAllowedOrigin\(origin\)/);
  assert.match(token, /"Access-Control-Allow-Origin": origin/);
  assert.match(token, /chat_group_call_sessions/);
  assert.match(token, /Malachite-Group-\[a-f0-9\]\{32\}/);
  assert.doesNotMatch(token, /from\(\"call_sessions\"\)/);
  assert.match(migration, /grant execute on function public\.group_call_token_eligible\(uuid,uuid\) to service_role/);
});

test('group call records are member-readable but client writes are RPC-only', () => {
  assert.match(migration, /enable row level security/);
  assert.match(migration, /revoke all on table public\.chat_group_call_sessions,public\.chat_group_call_participants from public,anon,authenticated/);
  assert.match(migration, /grant select on table public\.chat_group_call_sessions,public\.chat_group_call_participants to authenticated/);
  assert.match(migration, /chat_group_call_sessions_read_member/);
  assert.match(migration, /chat_group_call_participants_read_member/);
});

test('group and one-to-one calls explicitly block overlap in both directions', () => {
  assert.match(directCalls, /if\(window\.malIsGroupCallActive&&window\.malIsGroupCallActive\(\)\)\{alert\('Termine d’abord l’appel de groupe/);
  assert.match(groups, /if\(window\.malIsDirectCallActive&&window\.malIsDirectCallActive\(\)\)throw new Error\('Termine d’abord ton appel individuel\.'/);
  assert.match(directCalls, /window\.malIsDirectCallActive=function\(\)\{return !!callState\|\|!!jitsiApi\|\|callBusy\|\|!!incoming\}/);
  assert.match(directCalls, /async function acceptIncoming\(\)[\s\S]*?if\(window\.malIsGroupCallActive&&window\.malIsGroupCallActive\(\)\)\{alert\('Termine d’abord l’appel de groupe avant de répondre/);
  assert.match(groups, /async function joinGroupCall\(sessionId\)[\s\S]*?if\(window\.malIsDirectCallActive&&window\.malIsDirectCallActive\(\)\)throw new Error\('Termine d’abord ton appel individuel avant de rejoindre/);
  assert.match(groups, /window\.malIsGroupCallActive=function\(\)\{return groupCallStarting\|\|!!groupCallApi\|\|!!groupCallSessionId\}/);
});

test('group messaging runtime remains mounted independently of the one-to-one call module', () => {
  assert.match(groups, /function openGroup\(id\)/);
  assert.match(groups, /send_chat_group_message/);
  assert.match(directCalls, /async function startCall\(mode\)/);
});
