DO $$
BEGIN
 IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname='supabase_realtime')
    AND NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename='chat_group_members'
    ) THEN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_group_members;
 END IF;
END
$$;