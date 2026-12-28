import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(path, "utf8");
const html = read("index.html");
const app = read("app-core.js");
const groups = read("malachite-groups.js");
const directCalls = read("calls.js");
const css = read("malachite-groups.css");
const sw = read("sw.js");
const migration = read("supabase/migrations/20261228001000_malachite_group_chat_foundation.sql");
const groupCallsMigration = read("supabase/migrations/20261228150000_group_call_sessions_isolated_from_direct_calls.sql");
const hardening = read("supabase/migrations/20261228003000_harden_group_chat_media_for_suspended_members.sql");
const mobileMime = read("supabase/migrations/20261228004000_expand_group_media_mobile_mime_support.sql");
const realtimeMembers = read("supabase/migrations/20261228006000_add_group_members_to_realtime_publication.sql");
const helperScope = read("supabase/migrations/20261228008000_scope_group_membership_helpers_to_current_user.sql");
const runtimeChecks = read("supabase/tests/group_chat_checks.sql");

test("group conversations are mounted only inside the authenticated Messages inbox", () => {
  assert.match(app, /id="malGroupsMount"/);
  assert.match(app, /tab==='chat'&&!open&&window\.malGroupsMount\)window\.malGroupsMount\(\)/);
  assert.match(html, /malachite-groups\.js\?v=20261228-groups-v8/);
  assert.match(html, /malachite-groups\.css\?v=20261228-groups-v4/);
});

test("group realtime subscriptions are released after a successful member sign-out", () => {
  const signOut = app.slice(app.indexOf("async function out()"), app.indexOf("function mascotHint()"));
  assert.match(signOut, /window\.malGroupsCleanup/);
  assert.match(groups, /window\.malGroupsCleanup=function\(\)/);
  assert.match(groups, /function cleanChannel\(\)[\s\S]*?state\.listChannel=null/);
});

test("group invitation and messaging workflows use the server-owned RPCs", () => {
  for (const rpc of [
    "create_chat_group",
    "respond_chat_group_invitation",
    "send_chat_group_message",
    "mark_chat_group_messages_read",
    "leave_chat_group"
  ]) assert.ok(groups.includes("rpc('" + rpc + "'"), rpc);
  assert.match(groups, /chat_group_members/);
  assert.match(groups, /chat_group_messages/);
  assert.match(groups, /postgres_changes/);
  assert.match(realtimeMembers, /ALTER PUBLICATION supabase_realtime ADD TABLE public\.chat_group_members/);
  assert.match(groups, /malGroupsOpenGroupById/);
  assert.match(groups, /function cleanThreadChannel\(\)/);
  const openGroup = groups.slice(groups.indexOf("async function openGroup"), groups.indexOf("async function loadMessages"));
  assert.match(openGroup, /cleanThreadChannel\(\)/);
  assert.match(openGroup, /await loadMessages\(id\);[\s\S]*?state\.active!==id\|\|!user\(\)\|\|user\(\)\.id!==state\.uid/);
  assert.doesNotMatch(openGroup, /cleanChannel\(\)/);
  assert.match(openGroup, /data-group-back[\s\S]*?mount\(true\)/);
  assert.match(groups, /data-group-create-form/);
  assert.doesNotMatch(groups, /prompt\(/);
  assert.match(read('malachite-user-experience.js'), /action_type === .group./);
});

test("group media uploads use the private bucket and participant-scoped path", () => {
  assert.match(groups, /storage\.from\('group-chat-media'\)\.upload\(path,file/);
  assert.match(groups, /path=id\+'\/'\+u\.id\+'/);
  assert.match(groups, /file\.size>20\*1024\*1024/);
  assert.match(groups, /accept="image\/\*,video\/\*,audio\/\*,\.pdf,\.doc,\.docx,\.xls,\.xlsx,\.txt,\.csv"/);
  assert.match(mobileMime, /text\/plain/);
  assert.match(mobileMime, /text\/csv/);
  assert.match(migration, /bucket_id='group-chat-media'/);
  assert.match(migration, /split_part\(name,'\/',2\)=\(select auth\.uid\(\)\)::text/);
  assert.match(migration, /m\.status='active'/);
  assert.match(hardening, /not private\.is_suspended/);
  assert.match(mobileMime, /image\/heic/);
  assert.match(mobileMime, /video\/quicktime/);
  assert.match(mobileMime, /audio\/mp4/);
});

test("group tables expose no direct member writes and all member access is RLS-scoped", () => {
  for (const table of ["chat_groups","chat_group_members","chat_group_messages","chat_group_message_receipts"]) {
    assert.match(migration, new RegExp("alter table public\\." + table + " enable row level security"));
  }
  assert.match(migration, /revoke all on table public\.chat_groups,public\.chat_group_members,[\s\S]*from public,anon,authenticated/);
  assert.match(migration, /grant select on table public\.chat_groups,public\.chat_group_members,[\s\S]*to authenticated/);
  assert.match(migration, /revoke all on function public\.send_chat_group_message\(uuid,text,text,text\) from public,anon/);
  assert.match(migration, /grant execute on function public\.send_chat_group_message\(uuid,text,text,text\) to authenticated/);
  assert.match(migration, /group_message_received/);
  assert.match(migration, /'group',new\.group_id::text/);
  assert.match(helperScope, /p_user_id=\(select auth\.uid\(\)\)/);
  assert.match(runtimeChecks, /group membership helper must not reveal another user membership/);
  assert.match(runtimeChecks, /group message helper must not reveal another user membership/);
});

test("group assets are present in both PWA caches and responsive styling is shipped", () => {
  assert.match(sw, /const CACHE = "malachite-static-v\\d+";/);
  assert.match(sw, /malachite-groups\.js\?v=20261228-groups-v8/);
  assert.match(sw, /malachite-groups\.css\?v=20261228-groups-v4/);
  assert.match(css, /@media\(max-width:480px\)/);
  assert.match(css, /overflow:auto/);
});


test("group list requests cannot publish stale results after an account switch or sign-out", () => {
  assert.match(groups, /var accountRevision=0/);
  assert.match(groups, /accountRevision\+\+;cleanChannel\(\);state=/);
  const mount = groups.slice(groups.indexOf("async function mount"), groups.indexOf("function renderList"));
  assert.match(mount, /var revision=accountRevision/);
  assert.equal((mount.match(/revision!==accountRevision\|\|!user\(\)\|\|user\(\)\.id!==u\.id/g)||[]).length, 2);
  assert.match(mount, /finally\{if\(revision===accountRevision\)state\.loading=false\}/);
});

test("late group-message responses cannot overwrite a newly opened group or signed-out account", () => {
  const load = groups.slice(groups.indexOf("async function loadMessages"), groups.indexOf("async function sendMessage"));
  assert.match(load, /var requestUid=u\.id/);
  assert.equal((load.match(/state\.active!==id\|\|!user\(\)\|\|user\(\)\.id!==requestUid\|\|!box\.isConnected/g)||[]).length, 3);
  assert.match(load, /await Promise\.all\(mediaRows[\s\S]*?state\.active!==id/);
});

test("group call UI uses isolated group sessions and JaaS tokens without replacing direct-call flow", () => {
  assert.match(groups, /start_chat_group_call/);
  assert.match(groups, /join_chat_group_call/);
  assert.match(groups, /malachite-jaas-group-token/);
  assert.match(groups, /data-group-call-audio/);
  assert.match(groups, /data-group-call-video/);
  assert.match(groups, /data-group-call-join/);
  assert.match(groups, /new window\.JitsiMeetExternalAPI/);
  assert.match(groups, /leave_chat_group_call/);
  assert.match(groups, /chat_group_call_sessions/);
  assert.match(directCalls, /window\.malLoadJaasSdkForGroup/);
  assert.match(directCalls, /window\.malIsDirectCallActive/);
  assert.match(groupCallsMigration, /chat_group_call_one_active_per_group/);
  assert.doesNotMatch(migration, /alter table public\.call_sessions|update public\.call_sessions|delete from public\.call_sessions|drop table public\.call_sessions/i);
});
