-- Keep the staging Realtime publication aligned with production for live messaging, receipts, calls and notifications.
alter publication supabase_realtime
add table public.call_sessions, public.message_receipts, public.messages, public.paiements, public.user_notifications;
