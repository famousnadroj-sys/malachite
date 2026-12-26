-- Allow authenticated customers to view only the logo/cover files of active professional profiles.
create policy business_media_profile_read on storage.objects
for select to authenticated
using (
 bucket_id='business-media'
 and exists (
  select 1 from public.business_profiles p
  join public.business_accounts b on b.id=p.business_id
  where (p.logo_path=objects.name or p.cover_path=objects.name)
   and b.account_status='active' and b.subscription_status='active'
   and b.subscription_ends_at>now()
 )
);