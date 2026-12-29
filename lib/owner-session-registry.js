const TEST_SUPABASE_URL = "https://sbawknyxcjslvhknomkd.supabase.co";

async function callRegistry(functionName, payload) {
  const url = process.env.MALACHITE_TEST_SUPABASE_URL || "";
  const apiKey = process.env.MALACHITE_TEST_SUPABASE_ANON_KEY || "";
  const registrySecret = process.env.MALACHITE_OWNER_SESSION_REGISTRY_SECRET || "";
  if (url !== TEST_SUPABASE_URL || apiKey.length < 20 || registrySecret.length < 48) return false;
  try {
    const response = await fetch(url + "/rest/v1/rpc/" + functionName, {
      method: "POST",
      headers: {
        apikey: apiKey,
        "Content-Type": "application/json",
        "Accept-Profile": "public",
        "Content-Profile": "public"
      },
      body: JSON.stringify({ ...payload, p_secret: registrySecret }),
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
