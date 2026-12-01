-- Keep payment intake and receipt uploads closed until the owner confirms
-- the dedicated receiving SIM and explicitly activates launch payments.
revoke insert on table public.paiements from public, anon, authenticated;
drop policy if exists "declarer un paiement" on public.paiements;
drop policy if exists "payment receipts owner upload" on storage.objects;
