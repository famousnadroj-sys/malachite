import { spawn } from "node:child_process";
import { createHmac } from "node:crypto";
import { createServer } from "node:http";

const port = 3197;
const base = `http://127.0.0.1:${port}`;
const registryPort = 3198;
const registryBase = `http://127.0.0.1:${registryPort}`;
const registrySessions = new Map();
const registryServer = createServer(async (req, res) => {
  let body = "";
  for await (const chunk of req) body += chunk;
  let payload = {};
  try { payload = JSON.parse(body); } catch {}
  const secretOk = payload.p_secret === "local-only-registry-test-secret-000000000000000000000000000000000000000000000000";
  let result = false;
  if (secretOk && req.method === "POST") {
    if (req.url === "/rest/v1/rpc/malachite_owner_session_register") {
      const expires = Date.parse(payload.p_expires_at);
      if (/^[a-f0-9]{64}$/.test(payload.p_jti || "") && expires > Date.now() && expires <= Date.now() + 31 * 60 * 1000) {
        registrySessions.set(payload.p_jti, { expires, revoked: false });
        result = true;
      }
    } else if (req.url === "/rest/v1/rpc/malachite_owner_session_validate") {
      const session = registrySessions.get(payload.p_jti);
      result = !!session && !session.revoked && session.expires > Date.now();
    } else if (req.url === "/rest/v1/rpc/malachite_owner_session_revoke") {
      const session = registrySessions.get(payload.p_jti);
      if (session) { session.revoked = true; result = true; }
    }
  }
  res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(result));
});
await new Promise((resolve, reject) => {
  registryServer.once("error", reject);
  registryServer.listen(registryPort, "127.0.0.1", resolve);
});
const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], {
  stdio: "ignore",
  env: {
    ...process.env,
    MALACHITE_OWNER_SESSION_REGISTRY_TEST_MODE: "true",
    MALACHITE_OWNER_SESSION_REGISTRY_TEST_URL: registryBase
  }
});
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function request(path, options = {}) {
  return fetch(base + path, { redirect: "manual", ...options });
}
async function expect(condition, message) {
  if (!condition) throw new Error(message);
}
try {
  let ready = false;
  for (let i = 0; i < 60; i++) {
    try {
      const response = await request("/healthz");
      if (response.status === 200) { ready = true; break; }
    } catch {}
    await wait(1000);
  }
  await expect(ready, "Next preview server did not become ready.");

  const root = await request("/");
  await expect(root.status === 307 && root.headers.get("location")?.includes("/owner-login"), "Unauthenticated root was not redirected to owner login.");

  const loginPage = await request("/owner-login");
  await expect(loginPage.status === 200 && (await loginPage.text()).includes("Espace de recette privé"), "Owner login page is not publicly reachable.");

  for (const path of ["/index.html", "/app-core.js", "/malachite-stories.css", "/preview-version.json", "/sw.js"]) {
    const response = await request(path);
    await expect(response.status === 307, "Unauthenticated access was not blocked for " + path);
  }

  const health = await request("/healthz");
  await expect(health.status === 200 && (await health.text()).includes('"status":"ok"'), "Health endpoint did not return a minimal 200 response.");

  const csrf = await request("/api/owner-login", {
    method: "POST",
    headers: { Origin: "https://evil.example", "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ username: process.env.MALACHITE_OWNER_USER, password: "wrong-password", next: "/index.html" })
  });
  await expect(csrf.status === 403, "Cross-origin owner login was not rejected.");

  const wrong = await request("/api/owner-login", {
    method: "POST",
    headers: { Origin: base, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ username: process.env.MALACHITE_OWNER_USER, password: "wrong-password", next: "/index.html" })
  });
  await expect(wrong.status === 303 && wrong.headers.get("location")?.includes("error=1"), "Invalid owner credentials were not rejected (status=" + wrong.status + ", location=" + wrong.headers.get("location") + ", body=" + (await wrong.clone().text()).slice(0,160) + ").");

  const login = await request("/api/owner-login", {
    method: "POST",
    headers: { Origin: "https://127.0.0.1:" + port, "x-forwarded-proto": "https", "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ username: process.env.MALACHITE_OWNER_USER, password: process.env.MALACHITE_OWNER_PASSWORD, next: "/index.html" })
  });
  await expect(login.status === 303, "Valid owner credentials did not establish a session.");
  const setCookie = login.headers.get("set-cookie") || "";
  const cookie = setCookie.split(";")[0];
  await expect(cookie.startsWith("malachite_owner_session="), "Owner session cookie was not issued.");
  const cookieAttributes = setCookie.toLowerCase();
  await expect(cookieAttributes.includes("httponly") && cookieAttributes.includes("secure") && cookieAttributes.includes("samesite=strict") && cookieAttributes.includes("max-age=1800"), "Owner session cookie flags or 30-minute lifetime are incorrect: " + setCookie);

  const app = await request("/index.html", { headers: { Cookie: cookie } });
  const appHtml = await app.text();
  await expect(app.status === 200 && appHtml.includes("Malachite"), "Authenticated application entry did not load.");

  const js = await request("/app-core.js", { headers: { Cookie: cookie } });
  const jsText = await js.text();
  await expect(js.status === 200, "Authenticated JavaScript module was not served.");
  await expect(jsText.includes("sbawknyxcjslvhknomkd"), "Built app does not contain the test project id.");
  await expect(!jsText.includes("tscsmemsvgacqioncash"), "Built app contains a production project id.");

  const css = await request("/malachite-stories.css", { headers: { Cookie: cookie } });
  await expect(css.status === 200, "Authenticated CSS asset was not served.");

  const media = await request("/assets/malachite-welcome-poster.svg", { headers: { Cookie: cookie } });
  await expect(media.status === 200 && (media.headers.get("content-type") || "").includes("image/svg+xml"), "Authenticated media asset was not served.");

  const worker = await request("/sw.js", { headers: { Cookie: cookie } });
  const workerText = await worker.text();
  await expect(worker.status === 200, "Authenticated private service worker was not served.");
  await expect(!/caches\.open\(|cache\.put\(|cache\.match\(/.test(workerText), "Private service worker still caches protected app assets.");
  await expect(workerText.includes('self.addEventListener("push"') && workerText.includes('self.addEventListener("notificationclick"'), "Private service worker lost push or notification click handling.");

  const version = await request("/preview-version.json", { headers: { Cookie: cookie } });
  const versionData = await version.json();
  await expect(version.status === 200 && versionData.supabase_project === "sbawknyxcjslvhknomkd" && versionData.payments_enabled === false, "Preview version metadata does not prove test-only Supabase and paused payments.");

  for (const path of ["/owner-preview/serve.py", "/supabase/migrations/private.sql", "/scripts/validate.mjs", "/.github/workflows/ci.yml", "/.env", "/vercel.json", "/package.json"]) {
    const response = await request(path, { headers: { Cookie: cookie } });
    await expect(response.status === 404, "Internal/configuration path was exposed: " + path);
  }

  const expiredPayload = process.env.MALACHITE_OWNER_USER + "|" + String(Date.now() - 60000) + "|" + "a".repeat(64);
  const expiredEncoded = Buffer.from(expiredPayload).toString("base64url");
  const expiredSig = createHmac("sha256", process.env.MALACHITE_OWNER_SESSION_SECRET).update(expiredPayload).digest("base64url");
  const expired = await request("/index.html", { headers: { Cookie: "malachite_owner_session=" + expiredEncoded + "." + expiredSig } });
  await expect(expired.status === 307 && expired.headers.get("location")?.includes("/owner-login"), "Expired session was not rejected.");
  await expect((expired.headers.get("set-cookie") || "").toLowerCase().includes("max-age=0"), "Expired session cookie was not cleared.");

  const unknownJti = "b".repeat(64);
  const unknownPayload = process.env.MALACHITE_OWNER_USER + "|" + String(Date.now() + 60000) + "|" + unknownJti;
  const unknownEncoded = Buffer.from(unknownPayload).toString("base64url");
  const unknownSig = createHmac("sha256", process.env.MALACHITE_OWNER_SESSION_SECRET).update(unknownPayload).digest("base64url");
  const unknown = await request("/index.html", { headers: { Cookie: "malachite_owner_session=" + unknownEncoded + "." + unknownSig } });
  await expect(unknown.status === 307, "A correctly signed but unregistered owner session was accepted.");

  const traversal = await request("/%2e%2e/owner-preview/serve.py", { headers: { Cookie: cookie } });
  await expect(traversal.status === 400 || traversal.status === 404, "Path traversal was not rejected.");

  const appRoute = await request("/messages", { headers: { Cookie: cookie } });
  await expect(appRoute.status === 307 && appRoute.headers.get("location")?.endsWith("/index.html"), "Application route did not fall back to the app entry.");

  const logout = await request("/owner-logout", { headers: { Cookie: cookie } });
  const logoutCookie = (logout.headers.get("set-cookie") || "").toLowerCase();
  await expect(logout.status === 303 && logout.headers.get("location")?.includes("/owner-login"), "Owner logout did not return to the login page.");
  await expect(logoutCookie.includes("max-age=0"), "Owner logout did not expire the session cookie.");
  const clearSiteData = (logout.headers.get("clear-site-data") || "").toLowerCase();
  await expect(clearSiteData.includes('"cache"'), "Owner logout did not clear the HTTP cache.");
  await expect(!clearSiteData.includes('"storage"'), "Owner logout must preserve the member Supabase storage/session.");
  const repeatedLogout = await request("/owner-logout", { headers: { Cookie: cookie } });
  await expect(repeatedLogout.status === 303 && (repeatedLogout.headers.get("set-cookie") || "").toLowerCase().includes("max-age=0"), "Repeated owner logout was not idempotent.");
  const replay = await request("/index.html", { headers: { Cookie: cookie } });
  await expect(replay.status === 307 && replay.headers.get("location")?.includes("/owner-login"), "A copied owner session remained valid after server-side logout revocation.");

  console.log("Vercel owner gateway integration: PASS (unauthenticated block, CSRF rejection, valid/invalid login, proxy-origin handling, 30-minute signed session, expiry, app routes, JS/CSS/media, test-project metadata, healthz, internal paths, traversal).");
} finally {
  child.kill("SIGTERM");
  registryServer.close();
}
