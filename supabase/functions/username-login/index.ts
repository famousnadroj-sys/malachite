import { createClient } from "npm:@supabase/supabase-js@2";

const TEST_SUPABASE_URL = "https://sbawknyxcjslvhknomkd.supabase.co";
const TEST_STAGING_ORIGIN = "https://malachite-staging-preview-v4.onrender.com";
const ALLOWED_ORIGINS = new Set([
  "https://famousnadroj-sys.github.io",
  ...(Deno.env.get("SUPABASE_URL") === TEST_SUPABASE_URL ? [TEST_STAGING_ORIGIN] : []),
]);
const corsHeaders = (origin: string | null) => {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Cache-Control": "no-store",
    "Content-Type": "application/json",
    "Vary": "Origin",
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) headers["Access-Control-Allow-Origin"] = origin;
  return headers;
};
function reply(status: number, body: Record<string, unknown>, origin: string | null) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders(origin) });
}
function keyFromEnv(modern: string, legacy: string): string {
  const raw = Deno.env.get(modern);
  if (raw) {
    try { const parsed = JSON.parse(raw); if (parsed.default) return parsed.default; }
    catch { return raw; }
  }
  return Deno.env.get(legacy) ?? "";
}
async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
// In ILIKE, "_" and "%" are wildcards. Usernames may contain "_", so escape it.
function exactIlike(value: string): string {
  return value.replace(/[\\_%]/g, "\\$&");
}
async function readBodyLimited(req: Request, maxBytes: number): Promise<string | null> {
  const reader = req.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(merged);
}
Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    return new Response(JSON.stringify({ error: "origin_not_allowed" }), {
      status: 403,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "Vary": "Origin" },
    });
  }
  if (req.method === "OPTIONS") {
    if (!origin || !ALLOWED_ORIGINS.has(origin)) return new Response("forbidden", { status: 403 });
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }
  if (req.method !== "POST") return reply(405, { error: "Méthode non autorisée." }, origin);
  const contentLength = Number(req.headers.get("content-length") || "0");
  if (contentLength > 8192) return reply(413, { error: "Requête trop volumineuse." }, origin);
  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const secret = keyFromEnv("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");
  const publishable = keyFromEnv("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY");
  if (!url || !secret || !publishable) return reply(503, { error: "Service temporairement indisponible." }, origin);

  let body: { username?: string; password?: string; action?: string };
  try {
    const raw = await readBodyLimited(req, 8192);
    if (raw === null) return reply(413, { error: "Requête trop volumineuse." }, origin);
    body = JSON.parse(raw);
  } catch {
    return reply(400, { error: "Requête invalide." }, origin);
  }

  const username = String(body.username ?? "").trim().toLowerCase();
  if (!/^[a-z0-9_]{3,24}$/.test(username)) return reply(400, { error: "Nom d’utilisateur invalide." }, origin);
  const usernamePattern = exactIlike(username);
  const password = String(body.password ?? "");
  if (body.action !== "check" && (!password || password.length > 256)) {
    return reply(400, { error: "Identifiants incorrects." }, origin);
  }

  const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  // Trust only the edge-provided client IP. Caller-controlled forwarding headers
  // must never become a rate-limit identity; fail closed if Cloudflare omits it.
  const ip = req.headers.get("cf-connecting-ip")?.trim();
  if (!ip || ip.length > 256) return reply(503, { error: "Protection anti-abus indisponible." }, origin);
  const [ipHash, usernameHash] = await Promise.all([sha256(ip), sha256(username)]);
  const { data: allowed, error: rateError } = await admin.rpc("consume_username_login_attempt", {
    p_ip_hash: ipHash,
    p_username_hash: usernameHash,
  });
  if (rateError) return reply(503, { error: "Service temporairement indisponible." }, origin);
  if (allowed !== true) return reply(429, { error: "Trop de tentatives. Réessaie dans 15 minutes." }, origin);

  if (body.action === "check") {
    const found = await admin.from("login_names").select("user_id").ilike("username", usernamePattern).maybeSingle();
    if (found.error) return reply(503, { error: "Vérification indisponible." }, origin);
    let callerId: string | null = null;
    const authHeader = req.headers.get("authorization") ?? "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (token && token !== publishable) {
      const caller = await admin.auth.getUser(token);
      callerId = caller.data.user?.id ?? null;
    }
    return reply(200, { available: !found.data || found.data.user_id === callerId }, origin);
  }

  const match = await admin.from("login_names").select("user_id").ilike("username", usernamePattern).maybeSingle();
  if (match.error || !match.data?.user_id) return reply(400, { error: "Nom d’utilisateur ou mot de passe incorrect." }, origin);
  const account = await admin.auth.admin.getUserById(match.data.user_id);
  const email = account.data.user?.email;
  if (account.error || !email) return reply(400, { error: "Nom d’utilisateur ou mot de passe incorrect." }, origin);
  const client = createClient(url, publishable, { auth: { persistSession: false, autoRefreshToken: false } });
  const signed = await client.auth.signInWithPassword({ email, password });
  if (signed.error || !signed.data.session) return reply(400, { error: "Nom d’utilisateur ou mot de passe incorrect." }, origin);
  return reply(200, { session: signed.data.session }, origin);
});
