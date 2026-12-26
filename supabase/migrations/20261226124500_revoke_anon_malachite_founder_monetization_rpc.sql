revoke all on function public.founder_monetization_overview(timestamptz,timestamptz) from anon;
revoke all on function public.founder_create_sponsored_campaign(text,text,text) from anon;
revoke all on function public.founder_set_sponsored_campaign_status(uuid,text) from anon;
grant execute on function public.founder_monetization_overview(timestamptz,timestamptz) to authenticated;
grant execute on function public.founder_create_sponsored_campaign(text,text,text) to authenticated;
grant execute on function public.founder_set_sponsored_campaign_status(uuid,text) to authenticated;
