import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const APP_ORIGIN = "https://famousnadroj-sys.github.io";
const TEST_SUPABASE_URL = "https://sbawknyxcjslvhknomkd.supabase.co";
const TEST_STAGING_ORIGIN = "https://malachite-staging-preview-v4.onrender.com";
const PREVIEW_ORIGINS = new Set([
  "https://malachite-call-preview-git-stabilisation-2027-00cbcc-malachite4.vercel.app",
  "https://malachite-call-preview-nq94iyzxa-malachite4.vercel.app",
  ...(Deno.env.get("SUPABASE_URL") === TEST_SUPABASE_URL ? [TEST_STAGING_ORIGIN] : []),
]);
function isAllowedOrigin(origin: string | null): origin is string {
  return origin === APP_ORIGIN || (!!origin && PREVIEW_ORIGINS.has(origin));
}
const corsHeaders = {
  "Access-Control-Allow-Origin": APP_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
};
function json(body: unknown, status = 200, origin = APP_ORIGIN): Response {
  return new Response(JSON.stringify(body), {
    status, headers: { ...corsHeaders, "Access-Control-Allow-Origin": origin, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
function base64url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}
function encodeJson(value: unknown): string {
  return base64url(new TextEncoder().encode(JSON.stringify(value)));
}
function pemToDer(pem: string): ArrayBuffer {
  const normalized = pem.replace(/\\n/g, "\n").trim();
  if (!normalized.includes("BEGIN PRIVATE KEY")) throw new Error("invalid_private_key");
  const body = normalized.replace("-----BEGIN PRIVATE KEY-----", "").replace("-----END PRIVATE KEY-----", "").replace(/\s/g, "");
  const binary = atob(body), bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}
function normalizeKeyId(appId: string, keyId: string): string {
  let value = keyId.trim();
  if (value.startsWith(appId + "/")) value = value.slice(appId.length + 1);
  value = value.replace(/^\/+/, "");
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(value)) throw new Error("invalid_key_id");
  return value;
}
async function signToken(appId: string, keyId: string, pem: string, room: string, userId: string, name: string, expiresAt: number): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "RS256", kid: appId + "/" + keyId, typ: "JWT" };
  const payload = {
    aud: "jitsi", iss: "chat", sub: appId, nbf: now - 5, exp: expiresAt, room,
    context: { user: { id: userId, name, moderator: "false" }, features: {
      livestreaming: false, recording: false, transcription: false,
      "outbound-call": false, "inbound-call": false, "file-upload": false,
    }, room: { regex: false } },
  };
  const unsigned = encodeJson(header) + "." + encodeJson(payload);
  const key = await crypto.subtle.importKey("pkcs8", pemToDer(pem),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  if ((key.algorithm as RsaHashedKeyAlgorithm).modulusLength !== 4096) throw new Error("invalid_key_size");
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned));
  return unsigned + "." + base64url(new Uint8Array(signature));
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return isAllowedOrigin(origin)
    ? new Response("ok", { headers: { ...corsHeaders, "Access-Control-Allow-Origin": origin } })
    : json({ error: "origin_not_allowed" }, 403);
  if (!isAllowedOrigin(origin)) return json({ error: "origin_not_allowed" }, 403);
  const respond = (body: unknown, status = 200) => json(body, status, origin);
  if (req.method !== "POST") return respond({ error: "method_not_allowed" }, 405);
  const supabaseUrl = Deno.env.get("SUPABASE_URL"), anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"), appId = Deno.env.get("JAAS_APP_ID");
  const keyId = Deno.env.get("JAAS_API_KEY_ID"), privateKey = Deno.env.get("JAAS_PRIVATE_KEY");
  if (!supabaseUrl || !anonKey || !serviceKey || !appId || !keyId || !privateKey) return respond({ error: "secure_call_provider_not_configured" }, 503);
  if (!appId.startsWith("vpaas-magic-cookie-") || appId.includes("/")) return respond({ error: "invalid_jaas_app_id" }, 503);
  const bearer = (req.headers.get("authorization") || "").match(/^Bearer\s+(.+)$/i);
  if (!bearer) return respond({ error: "not_authenticated" }, 401);
  const auth = createClient(supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: "Bearer " + bearer[1] } } });
  const { data: authData, error: authError } = await auth.auth.getUser();
  if (authError || !authData.user) return respond({ error: "not_authenticated" }, 401);
  let body: unknown;
  try {
    if (Number(req.headers.get("content-length") || "0") > 2048) return respond({ error: "request_too_large" }, 413);
    body = await req.json();
  } catch { return respond({ error: "invalid_json" }, 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return respond({ error: "invalid_request_body" }, 400);
  const sessionId = (body as { group_call_session_id?: unknown }).group_call_session_id;
  if (typeof sessionId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(sessionId)) return respond({ error: "invalid_session_id" }, 400);
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: eligible, error: eligibilityError } = await admin.rpc("group_call_token_eligible", { p_session_id: sessionId, p_user_id: authData.user.id });
  if (eligibilityError) return respond({ error: "group_call_eligibility_check_failed" }, 500);
  if (eligible !== true) return respond({ error: "group_call_participant_not_eligible" }, 403);
  const { data: session, error: sessionError } = await admin.from("chat_group_call_sessions")
    .select("id,room,status,expires_at").eq("id", sessionId).maybeSingle();
  if (sessionError) return respond({ error: "group_call_session_lookup_failed" }, 500);
  if (!session || session.status !== "active" || new Date(session.expires_at).getTime() <= Date.now()) return respond({ error: "group_call_not_active" }, 403);
  if (typeof session.room !== "string" || !/^Malachite-Group-[a-f0-9]{32}$/.test(session.room)) return respond({ error: "invalid_group_call_room" }, 403);
  const { data: profile } = await admin.from("profiles").select("prenom").eq("id", authData.user.id).maybeSingle();
  const displayName = typeof profile?.prenom === "string" && profile.prenom.trim() ? profile.prenom.trim().slice(0, 60) : "Membre Malachite";
  const now = Math.floor(Date.now() / 1000), expires = Math.min(now + 3600, Math.floor(new Date(session.expires_at).getTime() / 1000));
  if (!Number.isFinite(expires) || expires <= now + 5) return respond({ error: "group_call_expiring" }, 403);
  try {
    const jwt = await signToken(appId, normalizeKeyId(appId, keyId), privateKey, session.room, authData.user.id, displayName, expires);
    return respond({ jwt, domain: "8x8.vc", roomName: appId + "/" + session.room, expires_in: expires - now });
  } catch (error) {
    console.error("Group JaaS token signing failed", error);
    return respond({ error: "secure_group_call_provider_unavailable" }, 503);
  }
});
