const TEST_SUPABASE_URL = "https://sbawknyxcjslvhknomkd.supabase.co";

function registryConfig() {
  const localTest = process.env.MALACHITE_OWNER_SESSION_REGISTRY_TEST_MODE === "true"
    && !process.env.VERCEL
    && /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.MALACHITE_OWNER_SESSION_REGISTRY_TEST_URL || "");
  const url = localTest ? process.env.MALACHITE_OWNER_SESSION_REGISTRY_TEST_URL : (process.env.MALACHITE_TEST_SUPABASE_URL || "");
  const apiKey = localTest ? "local-test-publishable-key" : (process.env.MALACHITE_TEST_SUPABASE_ANON_KEY || "");
  const secret = localTest ? "local-only-registry-test-secret-000000000000000000000000000000000000000000000000" : (process.env.MALACHITE_OWNER_SESSION_REGISTRY_SECRET || "");
  if (localTest) return { url, apiKey, secret };
  if (url !== TEST_SUPABASE_URL || apiKey.length < 20 || secret.length < 48) return null;
  return { url, apiKey, secret };
}

async function callRegistry(functionName, payload) {
  const config = registryConfig();
  if (!config) return false;
  try {
    const response = await fetch(config.url + "/rest/v1/rpc/" + functionName, {
      method: "POST",
      headers: {
        apikey: config.apiKey,
        "Content-Type": "application/json",
        "Accept-Profile": "public",
        "Content-Profile": "public"
      },
      body: JSON.stringify({ ...payload, p_secret: config.secret }),
      cache: "no-store",
      signal: AbortSignal.timeout(4000)
    });
    if (!response.ok) return false;
    return (await response.json()) === true;
  } catch {
    return false;
  }
}

export function registerOwnerSession(jti, expiresAt) {
  return callRegistry("malachite_owner_session_register", {
    p_jti: jti,
    p_expires_at: new Date(expiresAt).toISOString()
  });
}

export function validateOwnerSession(jti) {
  return callRegistry("malachite_owner_session_validate", { p_jti: jti });
}

export function revokeOwnerSession(jti) {
  return callRegistry("malachite_owner_session_revoke", { p_jti: jti });
}
