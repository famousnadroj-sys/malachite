import assert from "node:assert/strict";

const supabaseUrl = process.env.SUPABASE_URL;
const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
const allowedOrigin = "https://famousnadroj-sys.github.io";
assert.ok(supabaseUrl, "SUPABASE_URL is required");
assert.ok(publishableKey, "SUPABASE_PUBLISHABLE_KEY is required");

async function call(slug, method, { origin = allowedOrigin, body, headers = {} } = {}) {
  return fetch(new URL("/functions/v1/" + slug, supabaseUrl), {
    method,
    headers: {
      apikey: publishableKey,
      ...(origin ? { Origin: origin } : {}),
      ...(method === "OPTIONS" ? {
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "authorization, apikey, content-type, x-client-info",
      } : {}),
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body } : {}),
    signal: AbortSignal.timeout(15000),
  });
}

for (const slug of [
  "username-login",
  "malachite-jaas-token",
  "malachite-call-push",
  "admin-user-moderation",
  "malachite-admin-push",
  "malachite-ai-manager",
]) {
  const preflight = await call(slug, "OPTIONS");
  assert.ok(preflight.status === 200 || preflight.status === 204, slug + " must accept the production CORS preflight");
  assert.equal(preflight.headers.get("access-control-allow-origin"), allowedOrigin, slug + " must return the exact production origin");

  const rejected = await call(slug, "OPTIONS", { origin: "https://untrusted.example" });
  assert.equal(rejected.status, 403, slug + " must reject an unapproved browser origin");
  assert.notEqual(rejected.headers.get("access-control-allow-origin"), "https://untrusted.example");
}

const retiredVercelOrigin = await call("username-login", "OPTIONS", {
  origin: "https://malachite-call-preview.vercel.app",
});
assert.equal(retiredVercelOrigin.status, 403, "username-login must reject the retired Vercel preview origin");
assert.notEqual(retiredVercelOrigin.headers.get("access-control-allow-origin"), "https://malachite-call-preview.vercel.app");

for (const [slug, size] of [
  ["username-login", 9000],
  ["malachite-admin-push", 9000],
  ["malachite-ai-worker", 9000],
]) {
  const response = await call(slug, "POST", { body: "x".repeat(size) });
  assert.equal(response.status, 413, slug + " must reject an oversized request before processing it");
}

console.log("Edge security smoke tests passed: production CORS allow-list and oversized-body rejection.");
