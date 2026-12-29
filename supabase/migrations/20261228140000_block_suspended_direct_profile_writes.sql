-- Prevent bypassing the guarded profile RPCs through direct table writes.
drop policy if exists "creer ses infos privees" on public.prives;
create policy "creer ses infos privees" on public.prives
for insert to authenticated
with check (
  id=(select auth.uid())
  and not private.is_suspended((select auth.uid()))
);

drop policy if exists "modifier ses infos privees" on public.prives;
create policy "modifier ses infos privees" on public.prives
for update to authenticated
using (
  id=(select auth.uid())
  and not private.is_suspended((select auth.uid()))
)
with check (
  id=(select auth.uid())
  and not private.is_suspended((select auth.uid()))
);

drop policy if exists "creer son profil" on public.profiles;
create policy "creer son profil" on public.profiles
for insert to authenticated
with check (
  id=(select auth.uid())
  and not private.is_suspended((select auth.uid()))
);

drop policy if exists "modifier son profil" on public.profiles;
create policy "modifier son profil" on public.profiles
for update to authenticated
using (
  id=(select auth.uid())
  and not private.is_suspended((select auth.uid()))
)
with check (
  id=(select auth.uid())
  and not private.is_suspended((select auth.uid()))
);
