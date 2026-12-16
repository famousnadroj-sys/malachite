-- Enable Postgres Changes for the public chat messages table.
-- The application subscribes to public.messages; realtime.messages is an internal
-- Supabase Broadcast table and does not replace this publication entry.
do $migration$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'messages'
  ) then
    execute 'alter publication supabase_realtime add table public.messages';
  end if;
end;
$migration$;
