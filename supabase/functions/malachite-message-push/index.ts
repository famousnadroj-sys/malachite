import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import webpush from "npm:web-push@3.6.7";

const ORIGIN = "https://famousnadroj-sys.github.io";
const TEST_SUPABASE_URL = "https://sbawknyxcjslvhknomkd.supabase.co";
const TEST_STAGING_ORIGIN = "https://malachite-staging-preview-v4.onrender.com";
const isStagingPreviewOrigin = (origin: string | null | undefined) =>
  Deno.env.get("SUPABASE_URL") === TEST_SUPABASE_URL &&
  !!origin && (origin === TEST_STAGING_ORIGIN ||
    /^https:\/\/malachite-call-preview-[a-z0-9-]+-malachite4\.vercel\.app$/.test(origin));
const isAllowedOrigin = (origin: string | null | undefined) => !!origin && (origin === ORIGIN || isStagingPreviewOrigin(origin));
const json = (body: Record<string, unknown>, status = 200, origin?: string | null) => {
  const headers: Record<string, string> = { "Content-Type": "application/json", "Cache-Control": "no-store", "Vary": "Origin" };
  if (isAllowedOrigin(origin)) headers["Access-Control-Allow-Origin"] = origin!;
  return new Response(JSON.stringify(body), { status, headers });
};
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
async function readBodyLimited(req: Request, maxBytes: number): Promise<string | null> {
  const length = req.headers.get("content-length");
  if (length && /^\d+$/.test(length) && Number(length) > maxBytes) return null;
  const reader = req.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { merged.set(chunk, offset); offset += chunk.byteLength; }
  return new TextDecoder().decode(merged);
}
function isAllowedWebPushEndpoint(value: string): boolean {
  if (typeof value !== "string" || value.length < 16 || value.length > 2048) return false;
  let endpoint: URL;
  try { endpoint = new URL(value); } catch { return false; }
  if (endpoint.protocol !== "https:" || endpoint.username || endpoint.password ||
      (endpoint.port !== "" && endpoint.port !== "443") || endpoint.hash) return false;
  const host = endpoint.hostname.toLowerCase();
  return ["fcm.googleapis.com", "web.push.apple.com", "push.services.mozilla.com",
    "push.services.opera.com", "notify.windows.com"].includes(host) ||
    host.endsWith(".push.services.mozilla.com") || host.endsWith(".notify.windows.com");
}
Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (origin && !isAllowedOrigin(origin)) return json({ error: "origin_not_allowed" }, 403, origin);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: {
    "Access-Control-Allow-Origin": isAllowedOrigin(origin) ? origin! : ORIGIN,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-malachite-hook",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400", "Vary": "Origin"
  }});
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405, origin);
  const url = Deno.env.get("SUPABASE_URL") || "";
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!url || !service) return json({ error: "server_configuration_missing" }, 503, origin);
  let body: Record<string, unknown>;
  try {
    const raw = await readBodyLimited(req, 8192);
    if (raw === null) return json({ error: "request_too_large" }, 413, origin);
    body = JSON.parse(raw || "{}");
  } catch { return json({ error: "invalid_json" }, 400, origin); }
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });

  // Public client actions authenticate the member explicitly because this function
  // also accepts server-to-server database webhooks without a Supabase JWT.
  if (body.action === "public-key" || body.action === "subscribe") {
    const anon = Deno.env.get("SUPABASE_ANON_KEY") || "";
    const token = (req.headers.get("authorization") || "").match(/^Bearer\s+(.+)$/i)?.[1];
    if (!anon || !token) return json({ error: "authentication_required" }, 401, origin);
    const userClient = createClient(url, anon, {
      global: { headers: { Authorization: "Bearer " + token } },
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const { data: authData, error: authError } = await userClient.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "invalid_session" }, 401, origin);
    if (body.action === "public-key") {
      const { data: secrets, error } = await admin.rpc("get_malachite_push_secrets");
      const publicKey = String(secrets?.malachite_vapid_public || "");
      if (error || !publicKey) return json({ error: "vapid_public_key_unavailable" }, 503, origin);
      return json({ publicKey }, 200, origin);
    }
    const subscription = body.subscription as any;
    const endpoint = typeof subscription?.endpoint === "string" ? subscription.endpoint : "";
    const p256dh = typeof subscription?.keys?.p256dh === "string" ? subscription.keys.p256dh : "";
    const authKey = typeof subscription?.keys?.auth === "string" ? subscription.keys.auth : "";
    if (!isAllowedWebPushEndpoint(endpoint)) return json({ error: "unsupported_push_provider" }, 400, origin);
    if (!p256dh || !authKey || p256dh.length > 256 || authKey.length > 256) return json({ error: "invalid_subscription" }, 400, origin);
    const label = typeof body.device_label === "string" ? body.device_label.slice(0, 80) : "Appareil";
    const { error } = await admin.from("message_push_subscriptions").upsert({
      user_id: authData.user.id, endpoint, p256dh, auth_key: authKey,
      device_label: label || "Appareil", last_seen_at: new Date().toISOString()
    }, { onConflict: "endpoint" });
    if (error) {
      console.error("Member message push subscription save failed", error.message);
      return json({ error: "subscription_save_failed" }, 503, origin);
    }
    return json({ ok: true, registered: true }, 200, origin);
  }

  const supplied = req.headers.get("x-malachite-hook") || "";
  const { data: secrets, error: secretError } = await admin.rpc("get_malachite_push_secrets");
  const expected = String(secrets?.malachite_push_hook || "");
  if (secretError || !supplied || supplied.length > 256 || !expected || !safeEqual(supplied, expected)) {
    return json({ error: "invalid_internal_hook" }, 401, origin);
  }

  if (body.action === "notification") {
    const notificationId = Number(body.notification_id);
    if (!Number.isSafeInteger(notificationId) || notificationId <= 0) {
      return json({ error: "invalid_notification_id" }, 400, origin);
    }
    const { data: claimed, error: claimError } = await admin.rpc("claim_user_notification_push", {
      p_notification_id: notificationId
    });
    if (claimError) return json({ error: "notification_queue_claim_failed" }, 503, origin);
    if (claimed !== true) {
      return json({ ok: true, sent: 0, skipped: true, reason: "already_claimed_delivered_or_exhausted" }, 200, origin);
    }

    const release = async (reason: string) => {
      await admin.from("user_notification_push_queue")
        .update({ processing_at: null, last_error: reason.slice(0, 240) })
        .eq("notification_id", notificationId);
    };
    const complete = async () => {
      await admin.from("user_notification_push_queue")
        .update({ delivered_at: new Date().toISOString(), processing_at: null, last_error: null })
        .eq("notification_id", notificationId);
    };
    try {
      const { data: notification, error: notificationError } = await admin.from("user_notifications")
        .select("id,user_id,kind,title,body,action_type,action_id")
        .eq("id", notificationId).maybeSingle();
      if (notificationError) throw new Error("notification_lookup_failed");
      if (!notification || !notification.user_id || notification.kind === "message_received") {
        await complete();
        return json({ ok: true, sent: 0, skipped: true, reason: "notification_unavailable_or_message" }, 200, origin);
      }
      const { data: recipient, error: recipientError } = await admin.from("prives")
        .select("prefs").eq("id", notification.user_id).maybeSingle();
      if (recipientError) throw new Error("notification_preferences_lookup_failed");
      const appSettings = recipient?.prefs?.app_settings || {};
      if (appSettings.message_push_enabled !== true) {
        await complete();
        return json({ ok: true, sent: 0, skipped: true, reason: "recipient_push_opt_out" }, 200, origin);
      }
      if (appSettings.message_push_enabled !== true) {
        await complete();
        return json({ ok: true, sent: 0, skipped: true, reason: "member_push_disabled" }, 200, origin);
      }
      const { data: subscriptions, error: subscriptionsError } = await admin.from("message_push_subscriptions")
        .select("id,endpoint,p256dh,auth_key").eq("user_id", notification.user_id);
      if (subscriptionsError) throw new Error("notification_subscriptions_lookup_failed");
      if (!subscriptions?.length) {
        await complete();
        return json({ ok: true, sent: 0, skipped: true, reason: "recipient_has_no_push_subscription" }, 200, origin);
      }
      const { data: vapid, error: vapidError } = await admin.rpc("get_malachite_push_secrets");
      const publicKey = String(vapid?.malachite_vapid_public || "");
      const privateKey = String(vapid?.malachite_vapid_private || "");
      if (vapidError || !publicKey || !privateKey) throw new Error("vapid_keys_missing");
      webpush.setVapidDetails("mailto:admin@malachite.app", publicKey, privateKey);
      const payload = JSON.stringify({
        type: "notification",
        title: String(notification.title || "Malachite").slice(0, 90),
        body: String(notification.body || "Tu as une nouvelle notification.").slice(0, 220),
        tag: "malachite-notification-" + notification.id,
        url: notification.action_type === "story" && notification.action_id ? "./?open_story=" + encodeURIComponent(String(notification.action_id)) : "./",
        silent: appSettings.notif_sound === false,
        vibrate: appSettings.notif_vibration === false ? [] : [100, 50, 100],
        notification_id: notification.id,
        notification_kind: notification.kind,
        action_type: notification.action_type || null,
        action_id: notification.action_id || null
      });
      let sent = 0, removed = 0, failed = 0;
      await Promise.all(subscriptions.map(async (sub: any) => {
        if (!isAllowedWebPushEndpoint(sub.endpoint)) {
          const { error } = await admin.from("message_push_subscriptions").delete().eq("id", sub.id);
          if (!error) removed++;
          return;
        }
        try {
          await webpush.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth_key } },
            payload, { TTL: 2419200, urgency: "normal" }
          );
          sent++;
        } catch (error: any) {
          const status = Number(error?.statusCode || 0);
          if (status === 404 || status === 410) {
            await admin.from("message_push_subscriptions").delete().eq("id", sub.id);
            removed++;
          } else {
            failed++;
            console.error("Member notification Push delivery failed", status || "unknown");
          }
        }
      }));
      if (sent > 0 || (failed === 0 && removed === subscriptions.length)) await complete();
      else await release("temporary_notification_push_delivery_failure");
      return json({ ok: true, sent, removed, failed }, 200, origin);
    } catch (error) {
      const reason = error instanceof Error ? error.message : "notification_push_failed";
      await release(reason);
      console.error("Member notification Push dispatch failed", reason);
      return json({ error: "notification_push_dispatch_failed" }, 503, origin);
    }
  }

  if (body.action === "notification") {
    const notificationId = Number(body.notification_id);
    if (!Number.isSafeInteger(notificationId) || notificationId <= 0) {
      return json({ error: "invalid_notification_id" }, 400, origin);
    }
    const { data: claimed, error: claimError } = await admin.rpc("claim_user_notification_push", {
      p_notification_id: notificationId
    });
    if (claimError) return json({ error: "notification_queue_claim_failed" }, 503, origin);
    if (claimed !== true) {
      return json({ ok: true, sent: 0, skipped: true, reason: "already_claimed_delivered_or_exhausted" }, 200, origin);
    }

    const release = async (reason: string) => {
      await admin.from("user_notification_push_queue")
        .update({ processing_at: null, last_error: reason.slice(0, 240) })
        .eq("notification_id", notificationId);
    };
    const complete = async () => {
      await admin.from("user_notification_push_queue")
        .update({ delivered_at: new Date().toISOString(), processing_at: null, last_error: null })
        .eq("notification_id", notificationId);
    };
    try {
      const { data: notification, error: notificationError } = await admin.from("user_notifications")
        .select("id,user_id,kind,title,body,action_type,action_id,related_user_id")
        .eq("id", notificationId).maybeSingle();
      if (notificationError) throw new Error("notification_lookup_failed");
      if (!notification || !notification.user_id) {
        await complete();
        return json({ ok: true, sent: 0, skipped: true, reason: "notification_unavailable" }, 200, origin);
      }

      const { data: recipient, error: recipientError } = await admin.from("prives")
        .select("prefs").eq("id", notification.user_id).maybeSingle();
      if (recipientError) throw new Error("notification_preferences_lookup_failed");
      const appSettings = recipient?.prefs?.app_settings || {};

      const { data: subscriptions, error: subscriptionsError } = await admin.from("message_push_subscriptions")
        .select("id,endpoint,p256dh,auth_key").eq("user_id", notification.user_id);
      if (subscriptionsError) throw new Error("notification_subscriptions_lookup_failed");
      if (!subscriptions?.length) {
        await complete();
        return json({ ok: true, sent: 0, skipped: true, reason: "recipient_has_no_push_subscription" }, 200, origin);
      }

      const { data: vapid, error: vapidError } = await admin.rpc("get_malachite_push_secrets");
      const publicKey = String(vapid?.malachite_vapid_public || "");
      const privateKey = String(vapid?.malachite_vapid_private || "");
      if (vapidError || !publicKey || !privateKey) throw new Error("vapid_keys_missing");
      webpush.setVapidDetails("mailto:admin@malachite.app", publicKey, privateKey);

      const storyUrl = notification.action_type === "story" && notification.action_id
        ? "./?open_story=" + encodeURIComponent(String(notification.action_id))
        : "./";
      const payload = JSON.stringify({
        type: "notification",
        title: String(notification.title || "Malachite").slice(0, 120),
        body: String(notification.body || "Tu as une nouvelle notification.").slice(0, 240),
        tag: "malachite-notification-" + notification.id,
        url: storyUrl,
        notification_id: notification.id,
        notification_kind: notification.kind || "general",
        action_type: notification.action_type || null,
        action_id: notification.action_id || null,
        silent: appSettings.notif_sound === false,
        vibrate: appSettings.notif_vibration === false ? [] : [100, 50, 100]
      });

      let sent = 0, removed = 0, failed = 0;
      await Promise.all(subscriptions.map(async (sub: any) => {
        if (!isAllowedWebPushEndpoint(sub.endpoint)) {
          const { error } = await admin.from("message_push_subscriptions").delete().eq("id", sub.id);
          if (!error) removed++;
          return;
        }
        try {
          await webpush.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth_key } },
            payload, { TTL: 2419200, urgency: "normal" }
          );
          sent++;
        } catch (error: any) {
          const status = Number(error?.statusCode || 0);
          if (status === 404 || status === 410) {
            await admin.from("message_push_subscriptions").delete().eq("id", sub.id);
            removed++;
          } else {
            failed++;
            console.error("Member notification push delivery failed", status || "unknown");
          }
        }
      }));
      if (sent > 0 || (failed === 0 && removed === subscriptions.length)) await complete();
      else await release("temporary_notification_push_delivery_failure");
      return json({ ok: true, sent, removed, failed }, 200, origin);
    } catch (error) {
      const reason = error instanceof Error ? error.message : "notification_push_failed";
      await release(reason);
      console.error("Member notification push dispatch failed", reason);
      return json({ error: "notification_push_dispatch_failed" }, 503, origin);
    }
  }

  if (body.action !== "message") return json({ error: "unknown_internal_action" }, 400, origin);
  const messageId = Number(body.message_id);
  if (!Number.isSafeInteger(messageId) || messageId <= 0) return json({ error: "invalid_message_id" }, 400, origin);
  const { data: claimed, error: claimError } = await admin.rpc("claim_message_push", { p_message_id: messageId });
  if (claimError) return json({ error: "queue_claim_failed" }, 503, origin);
  if (claimed !== true) return json({ ok: true, sent: 0, skipped: true, reason: "already_claimed_delivered_or_exhausted" }, 200, origin);

  const release = async (reason: string) => {
    await admin.from("message_push_queue").update({ processing_at: null, last_error: reason.slice(0, 240) }).eq("message_id", messageId);
  };
  const complete = async () => {
    await admin.from("message_push_queue").update({ delivered_at: new Date().toISOString(), processing_at: null, last_error: null }).eq("message_id", messageId);
  };
  try {
    const { data: message, error: messageError } = await admin.from("messages")
      .select("id,de,a,media_type").eq("id", messageId).maybeSingle();
    if (messageError) throw new Error("message_lookup_failed");
    if (!message || !message.de || !message.a || message.de === message.a || message.media_type === "call") {
      await complete();
      return json({ ok: true, sent: 0, skipped: true, reason: "message_unavailable" }, 200, origin);
    }
    const { data: recipient, error: recipientError } = await admin.from("prives")
      .select("prefs").eq("id", message.a).maybeSingle();
    if (recipientError) throw new Error("recipient_preferences_lookup_failed");
    const appSettings = recipient?.prefs?.app_settings || {};
    if (appSettings.message_push_enabled !== true) {
      await complete();
      return json({ ok: true, sent: 0, skipped: true, reason: "message_push_disabled" }, 200, origin);
    }
    const { data: subscriptions, error: subscriptionsError } = await admin.from("message_push_subscriptions")
      .select("id,endpoint,p256dh,auth_key").eq("user_id", message.a);
    if (subscriptionsError) throw new Error("subscriptions_lookup_failed");
    if (!subscriptions?.length) {
      await complete();
      return json({ ok: true, sent: 0, skipped: true, reason: "recipient_has_no_push_subscription" }, 200, origin);
    }
    const { data: vapid, error: vapidError } = await admin.rpc("get_malachite_push_secrets");
    const publicKey = String(vapid?.malachite_vapid_public || "");
    const privateKey = String(vapid?.malachite_vapid_private || "");
    if (vapidError || !publicKey || !privateKey) throw new Error("vapid_keys_missing");
    webpush.setVapidDetails("mailto:admin@malachite.app", publicKey, privateKey);
    const { data: sender } = await admin.from("profiles").select("prenom").eq("id", message.de).maybeSingle();
    const senderName = typeof sender?.prenom === "string" && sender.prenom.trim()
      ? sender.prenom.trim().slice(0, 60) : "Un membre";
    const bodyText = message.media_type === "image" ? "T’a envoyé une photo."
      : message.media_type === "video" ? "T’a envoyé une vidéo."
      : message.media_type === "audio" ? "T’a envoyé un message vocal."
      : message.media_type === "document" ? "T’a envoyé un fichier."
      : "T’a envoyé un message.";
    const payload = JSON.stringify({
      type: "message", title: "Malachite · " + senderName, body: bodyText,
      tag: "malachite-message-" + message.de,
      url: "./?open_chat=" + encodeURIComponent(message.de),
      silent: appSettings.notif_sound === false,
      vibrate: appSettings.notif_vibration === false ? [] : [100, 50, 100],
      sender_id: message.de, message_id: message.id
    });
    let sent = 0, removed = 0, failed = 0;
    await Promise.all(subscriptions.map(async (sub: any) => {
      if (!isAllowedWebPushEndpoint(sub.endpoint)) {
        const { error } = await admin.from("message_push_subscriptions").delete().eq("id", sub.id);
        if (!error) removed++;
        return;
      }
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth_key } },
          payload, { TTL: 2419200, urgency: "high" }
        );
        sent++;
      } catch (error: any) {
        const status = Number(error?.statusCode || 0);
        if (status === 404 || status === 410) {
          await admin.from("message_push_subscriptions").delete().eq("id", sub.id);
          removed++;
        } else {
          failed++;
          console.error("Member message push delivery failed", status || "unknown");
        }
      }
    }));
    if (sent > 0 || (failed === 0 && removed === subscriptions.length)) await complete();
    else await release("temporary_push_delivery_failure");
    return json({ ok: true, sent, removed, failed }, 200, origin);
  } catch (error) {
    const reason = error instanceof Error ? error.message : "message_push_failed";
    await release(reason);
    console.error("Member message push dispatch failed", reason);
    return json({ error: "message_push_dispatch_failed" }, 503, origin);
  }
});
