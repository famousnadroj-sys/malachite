import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import webpush from "npm:web-push@3.6.7";
import { readBodyLimited } from "../_shared/request-body.ts";
import { isAllowedWebPushEndpoint } from "../_shared/push-endpoint.ts";

const ORIGIN = "https://famousnadroj-sys.github.io";
const isStagingPreviewOrigin = (origin: string | null | undefined) =>
  Deno.env.get("SUPABASE_URL") === "https://sbawknyxcjslvhknomkd.supabase.co" &&
  !!origin && /^https:\/\/malachite-call-preview-[a-z0-9-]+-malachite4\.vercel\.app$/.test(origin);
const isAllowedOrigin = (origin: string | null) => !!origin && (origin === ORIGIN || isStagingPreviewOrigin(origin));
const corsHeaders = (origin: string | null) => ({
  ...(isAllowedOrigin(origin) ? { "Access-Control-Allow-Origin": origin! } : {}),
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
});
const json = (body: unknown, status = 200, origin: string | null = null) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders(origin), "Content-Type": "application/json", "Cache-Control": "no-store" },
});

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const reply = (body: unknown, status = 200) => json(body, status, origin);
  if (req.method === "OPTIONS") return isAllowedOrigin(origin)
    ? new Response("ok", { headers: corsHeaders(origin) })
    : new Response("forbidden", { status: 403 });
  if (!isAllowedOrigin(origin)) return reply({ error: "origin_not_allowed" }, 403);
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL") || "";
  const anon = Deno.env.get("SUPABASE_ANON_KEY") || "";
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!url || !anon || !service) return reply({ error: "server_configuration_missing" }, 503);

  const token = (req.headers.get("authorization") || "").match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return reply({ error: "authentication_required" }, 401);
  const userClient = createClient(url, anon, {
    global: { headers: { Authorization: "Bearer " + token } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: auth, error: authError } = await userClient.auth.getUser(token);
  if (authError || !auth.user) return reply({ error: "invalid_session" }, 401);

  let body: Record<string, unknown>;
  try {
    const raw = await readBodyLimited(req, 8192);
    if (raw === null) return reply({ error: "request_too_large" }, 413);
    body = JSON.parse(raw || "{}");
  } catch { return reply({ error: "invalid_json" }, 400); }
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });

  if (body.action === "public-key") {
    const { data: secrets, error } = await admin.rpc("get_malachite_push_secrets");
    const publicKey = String(secrets?.malachite_vapid_public || "");
    if (error || !publicKey) return reply({ error: "vapid_public_key_unavailable" }, 503);
    return reply({ publicKey });
  }

  if (body.action === "subscribe") {
    const sub = body.subscription as any;
    const endpoint = typeof sub?.endpoint === "string" ? sub.endpoint : "";
    const p256dh = typeof sub?.keys?.p256dh === "string" ? sub.keys.p256dh : "";
    const authKey = typeof sub?.keys?.auth === "string" ? sub.keys.auth : "";
    if (!isAllowedWebPushEndpoint(endpoint)) return reply({ error: "unsupported_push_provider" }, 400);
    if (!p256dh || !authKey || p256dh.length > 256 || authKey.length > 256) return reply({ error: "invalid_subscription" }, 400);
    const label = typeof body.device_label === "string" ? body.device_label.slice(0, 80) : "Appareil";
    const { error } = await admin.from("call_push_subscriptions").upsert({
      user_id: auth.user.id, endpoint, p256dh, auth_key: authKey,
      device_label: label || "Appareil", last_seen_at: new Date().toISOString(),
    }, { onConflict: "endpoint" });
    if (error) {
      console.error("Call push subscription save failed", error.message);
      return reply({ error: "subscription_save_failed" }, 503);
    }
    return reply({ ok: true, registered: true });
  }

  if (body.action !== "notify") return reply({ error: "unknown_action" }, 400);
  const sessionId = typeof body.session_id === "string" ? body.session_id : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(sessionId)) {
    return reply({ error: "invalid_session_id" }, 400);
  }
  const { data: session, error: sessionError } = await admin.from("call_sessions")
    .select("id,caller_id,callee_id,mode,status,expires_at")
    .eq("id", sessionId).maybeSingle();
  if (sessionError) return reply({ error: "session_lookup_failed" }, 503);
  if (!session || session.caller_id !== auth.user.id || session.status !== "pending" ||
      !session.expires_at || new Date(session.expires_at).getTime() <= Date.now()) {
    return reply({ error: "call_not_pending_or_not_owned" }, 403);
  }

  const { data: subscriptions, error: subscriptionsError } = await admin.from("call_push_subscriptions")
    .select("id,endpoint,p256dh,auth_key").eq("user_id", session.callee_id);
  if (subscriptionsError) return reply({ error: "subscriptions_lookup_failed" }, 503);
  if (!subscriptions?.length) return reply({ ok: true, sent: 0, reason: "recipient_has_no_push_subscription" });
  const safeSubscriptions = subscriptions.filter((sub: any) => isAllowedWebPushEndpoint(sub.endpoint));
  const invalidSubscriptions = subscriptions.filter((sub: any) => !isAllowedWebPushEndpoint(sub.endpoint));
  const invalidResults = await Promise.all(invalidSubscriptions.map((sub: any) =>
    admin.from("call_push_subscriptions").delete().eq("id", sub.id)
  ));
  let removed = invalidResults.filter((result: any) => !result.error).length;
  if (!safeSubscriptions.length) {
    return reply({ ok: true, sent: 0, removed, failed: 0, reason: "no_valid_push_subscription" });
  }

  const { data: secrets, error: secretsError } = await admin.rpc("get_malachite_push_secrets");
  const publicKey = String(secrets?.malachite_vapid_public || "");
  const privateKey = String(secrets?.malachite_vapid_private || "");
  if (secretsError || !publicKey || !privateKey) return reply({ error: "vapid_keys_missing" }, 503);
  webpush.setVapidDetails("mailto:admin@malachite.app", publicKey, privateKey);

  const mode = session.mode === "video" ? "vidéo" : "audio";
  const { data: callerProfile } = await admin.from("profiles").select("prenom,photos").eq("id", session.caller_id).maybeSingle();
  const callerName = typeof callerProfile?.prenom === "string" && callerProfile.prenom.trim()
    ? callerProfile.prenom.trim().slice(0, 60)
    : "Un membre";
  let callerImage = "";
  const rawPhoto = Array.isArray(callerProfile?.photos) ? callerProfile.photos[0] : "";
  const photo = typeof rawPhoto === "string" ? rawPhoto : typeof rawPhoto?.path === "string" ? rawPhoto.path : "";
  if (photo) {
    if (photo.startsWith("https://") && !photo.includes("/storage/v1/object/")) callerImage = photo;
    else {
      let bucket = "profile-photos";
      let path = photo;
      const marker = "/storage/v1/object/";
      const markerIndex = path.indexOf(marker);
      if (markerIndex >= 0) {
        const parts = path.slice(markerIndex + marker.length).split("/");
        if (["public", "sign", "authenticated"].includes(parts[0])) parts.shift();
        bucket = decodeURIComponent(parts.shift() || bucket);
        path = parts.map(decodeURIComponent).join("/");
      } else {
        path = path.replace(/^\/+/, "");
        if (path.startsWith("photos/")) { bucket = "photos"; path = path.slice(7); }
        else if (path.startsWith("profile-photos/")) path = path.slice(15);
      }
      const signed = await admin.storage.from(bucket).createSignedUrl(path, 180);
      if (!signed.error && signed.data?.signedUrl) callerImage = signed.data.signedUrl;
    }
  }
  const payload = JSON.stringify({
    type: "incoming_call",
    title: "Malachite · " + callerName,
    body: callerName + " t’appelle en " + mode + ". Appuie pour répondre.",
    tag: "malachite-call-" + session.id,
    url: "./?incoming_call=" + encodeURIComponent(session.id),
    call_session_id: session.id,
    image: callerImage || undefined,
  });
  const { data: dispatchClaimed, error: dispatchClaimError } = await admin.rpc("claim_call_push_dispatch", {
    p_session_id: session.id,
    p_caller_id: auth.user.id,
  });
  if (dispatchClaimError) return reply({ error: "call_push_dispatch_claim_failed" }, 503);
  if (dispatchClaimed !== true) {
    return reply({ ok: true, sent: 0, removed, failed: 0, reason: "already_sent_or_rate_limited" });
  }

  let sent = 0, failed = 0;
  await Promise.all(safeSubscriptions.map(async (sub: any) => {
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth_key } },
        payload,
        { TTL: Math.max(30, Math.min(120, Math.floor((new Date(session.expires_at).getTime() - Date.now()) / 1000))), urgency: "high" },
      );
      sent++;
    } catch (error: any) {
      const status = Number(error?.statusCode || 0);
      if (status === 404 || status === 410) {
        await admin.from("call_push_subscriptions").delete().eq("id", sub.id);
        removed++;
      } else {
        failed++;
        console.error("Incoming call push failed", status || "unknown");
      }
    }
  }));
  if (sent > 0) {
    const { error: markSentError } = await admin.from("call_sessions")
      .update({ push_sent_at: new Date().toISOString() })
      .eq("id", session.id)
      .eq("caller_id", auth.user.id);
    if (markSentError) console.error("Incoming call push sent marker failed");
  }
  console.info('[Malachite call push] provider result', { subscriptionCount: subscriptions.length, sent, removed, failed });
  return reply({ ok: true, sent, removed, failed });
});