-- JaaS credentials were absent in production Edge Function logs.
-- Keep call creation disabled until the required secrets are configured and verified.
update private.call_provider_config
set enabled = false
where singleton = true;
