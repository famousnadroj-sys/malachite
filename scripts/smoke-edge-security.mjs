import assert from "node:assert/strict";

const supabaseUrl = process.env.SUPABASE_URL;
const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
const allowedOrigin = "https://famousnadroj-sys.github.io";

async function fetchWithTransientRetry(url, init, label) {
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await fetch(url, { ...init, signal: AbortSignal.timeout(45000) });
    } catch (error) {
      lastError = error;
      const transient = error?.name === "TimeoutError" || error?.name === "AbortError" || error instanceof TypeError;
      if (!transient || attempt === 3) throw error;
      console.warn(label + " transient network failure; retry " + (attempt + 1) + "/3");
      await new Promise(resolve => setTimeout(resolve, attempt * 1000));
    }
  }
  throw lastError;
}
assert.ok(supabaseUrl, "SUPABASE_URL is required");
assert.ok(publishableKey, "SUPABASE_PUBLISHABLE_KEY is required");

async function call(slug, method, { origin = allowedOrigin, body, headers = {} } = {}) {
  return fetchWithTransientRetry(new URL("/functions/v1/" + slug, supabaseUrl), {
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
    }, slug + " " + method);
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


const stagingUrl = process.env.STAGING_SUPABASE_URL;
const stagingPublishableKey = process.env.STAGING_SUPABASE_PUBLISHABLE_KEY;
if (Boolean(stagingUrl) !== Boolean(stagingPublishableKey)) {
  throw new Error("Both staging Supabase URL and publishable key must be supplied together.");
}
if (stagingUrl && stagingPublishableKey) {
  async function callStaging(slug, method, { origin = allowedOrigin, body } = {}) {
    return fetchWithTransientRetry(new URL("/functions/v1/" + slug, stagingUrl), {
      method,
      headers: {
        apikey: stagingPublishableKey,
        ...(origin ? { Origin: origin } : {}),
        ...(method === "OPTIONS" ? {
          "Access-Control-Request-Method": "POST",
          "Access-Control-Request-Headers": "authorization, apikey, content-type, x-client-info",
        } : {}),
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      ...(body !== undefined ? { body } : {}),
      }, "staging " + slug + " " + method);
  }
  const stagingPreflight = await callStaging("username-login", "OPTIONS");
  assert.ok(stagingPreflight.status === 200 || stagingPreflight.status === 204, "staging username-login must accept the production CORS preflight");
  assert.equal(stagingPreflight.headers.get("access-control-allow-origin"), allowedOrigin, "staging username-login must return the exact production origin");
  const stagingRejected = await callStaging("username-login", "OPTIONS", { origin: "https://untrusted.example" });
  assert.equal(stagingRejected.status, 403, "staging username-login must reject unapproved browser origins");
  const stagingOversized = await callStaging("username-login", "POST", { body: "x".repeat(9000) });
  assert.equal(stagingOversized.status, 413, "staging username-login must reject oversized request bodies");
  const groupCallPreflight = await callStaging("malachite-jaas-group-token", "OPTIONS");
  assert.ok(groupCallPreflight.status === 200 || groupCallPreflight.status === 204, "staging group-call token function must accept the approved CORS preflight");
  assert.equal(groupCallPreflight.headers.get("access-control-allow-origin"), allowedOrigin, "staging group-call token must return the exact approved origin");
  const groupCallRejected = await callStaging("malachite-jaas-group-token", "OPTIONS", { origin: "https://untrusted.example" });
  assert.equal(groupCallRejected.status, 403, "staging group-call token must reject unapproved browser origins");
  const previewOrigin = "https://malachite-call-preview-git-stabilisation-2027-00cbcc-malachite4.vercel.app";
  for (const slug of ["malachite-jaas-token", "malachite-jaas-group-token"]) {
    const previewPreflight = await callStaging(slug, "OPTIONS", { origin: previewOrigin });
    assert.ok(previewPreflight.status === 200 || previewPreflight.status === 204, "staging " + slug + " must allow the exact private preview origin");
    assert.equal(previewPreflight.headers.get("access-control-allow-origin"), previewOrigin, "staging " + slug + " must echo only the approved preview origin");
  }

}

console.log("Edge security smoke tests passed: production functions and staging username-login CORS/body limits.");
