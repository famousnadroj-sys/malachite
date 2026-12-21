import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import webpush from "npm:web-push@3.6.7";

const ORIGIN = "https://famousnadroj-sys.github.io";
const json = (body: Record<string, unknown>, status = 200, origin?: string | null) => {
  const headers: Record<string, string> = { "Content-Type": "application/json", "Cache-Control": "no-store", "Vary": "Origin" };
  if (origin === ORIGIN) headers["Access-Control-Allow-Origin"] = ORIGIN;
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
  if (origin && origin !== ORIGIN) return json({ error: "origin_not_allowed" }, 403, origin);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: {
    "Access-Control-Allow-Origin": ORIGIN,
    "Access-Control-Allow-Headers": "content-type, x-malachite-hook",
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
  const supplied = req.headers.get("x-malachite-hook") || "";
  const { data: secrets, error: secretError } = await admin.rpc("get_malachite_push_secrets");
  const expected = String(secrets?.malachite_push_hook || "");
  if (secretError || !supplied || supplied.length > 256 || !expected || !safeEqual(supplied, expected)) {
    return json({ error: "invalid_internal_hook" }, 401, origin);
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
    const { data: subscriptions, error: subscriptionsError } = await admin.from("call_push_subscriptions")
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
      sender_id: message.de, message_id: message.id
    });
    let sent = 0, removed = 0, failed = 0;
    await Promise.all(subscriptions.map(async (sub: any) => {
      if (!isAllowedWebPushEndpoint(sub.endpoint)) {
        const { error } = await admin.from("call_push_subscriptions").delete().eq("id", sub.id);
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
          await admin.from("call_push_subscriptions").delete().eq("id", sub.id);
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
