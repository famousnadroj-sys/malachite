-- Remove broad default grants from the Business catalogue.
-- RLS does not protect TRUNCATE, so authenticated clients must never receive it.
revoke all privileges on table public.business_catalog_items from anon;
grant select on table public.business_catalog_items to anon;

revoke references, trigger, truncate
  on table public.business_catalog_items
  from authenticated;

-- Authenticated owners keep the row-level INSERT/UPDATE/DELETE rights
-- required by the Business workspace; RLS remains the authority for scope.
