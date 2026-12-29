-- Add indexes for foreign keys identified by the staging performance advisor.
-- These are additive and preserve all existing rows, policies, and constraints.
create index if not exists chat_group_call_participants_group_id_idx
  on public.chat_group_call_participants (group_id);

create index if not exists chat_group_call_sessions_creator_id_idx
  on public.chat_group_call_sessions (creator_id);

create index if not exists chat_group_members_invited_by_idx
  on public.chat_group_members (invited_by);

create index if not exists chat_group_messages_sender_id_idx
  on public.chat_group_messages (sender_id);

create index if not exists profiles_location_area_province_idx
  on public.profiles (location_area_id, province_id);
