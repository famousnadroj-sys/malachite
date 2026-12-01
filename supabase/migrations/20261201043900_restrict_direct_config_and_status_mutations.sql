-- Keep status/config mutations server-controlled; payment operator config is read-only to clients.
revoke insert, update, delete on table public.config from authenticated;
revoke insert, update, delete on table public.statuts from authenticated;
