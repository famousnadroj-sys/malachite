import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const edge = readFileSync("supabase/functions/malachite-jaas-token/index.ts", "utf8");
const bodyReader = readFileSync("supabase/functions/_shared/request-body.ts", "utf8");
const keyDiagnostics = readFileSync("supabase/functions/_shared/jaas-key-diagnostics.ts", "utf8");
const calls = readFileSync("calls.js", "utf8");

test("JaaS endpoint accepts only the exact production origin and approved owner preview origins", () => {
  assert.match(edge, /const APP_ORIGIN = "https:\/\/famousnadroj-sys\.github\.io"/);
  assert.match(edge, /const PREVIEW_ORIGINS = new Set\(\[/);
  assert.match(edge, /malachite-call-preview-git-stabilisation-2027-00cbcc-malachite4\.vercel\.app/);
  assert.match(edge, /function isAllowedOrigin\(origin: string \| null\)/);
  assert.match(edge, /if \(!isAllowedOrigin\(origin\)\) return new Response\("forbidden", \{ status: 403 \}\)/);
  assert.match(edge, /if \(!isAllowedOrigin\(origin\)\) return json\(\{ error: "origin_not_allowed" \}, 403\)/);
  assert.match(edge, /"Access-Control-Allow-Origin": origin/);
  assert.doesNotMatch(edge, /Access-Control-Allow-Origin": "\*"/);
});

test("JaaS endpoint authenticates the user before processing either status or token actions", () => {
  const authPosition = edge.indexOf("const { data: authData, error: authError } = await authClient.auth.getUser()");
  const actionPosition = edge.indexOf("const action = typeof");
  assert.ok(authPosition >= 0 && actionPosition > authPosition);
  assert.match(edge, /if \(!bearer\) return respond\(\{ error: "not_authenticated" \}, 401\)/);
  assert.match(edge, /if \(authError \|\| !user\) return respond\(\{ error: "not_authenticated" \}, 401\)/);
});

test("JaaS endpoint bounds request-body size and rejects malformed actions", () => {
  assert.match(edge, /readBodyLimited\(req, 4096\)/);
  assert.match(edge, /if \(raw === null\) return respond\(\{ error: "request_too_large" \}, 413\)/);
  assert.match(edge, /if \(action !== "status" && action !== "token"\) return respond\(\{ error: "invalid_action" \}, 400\)/);
  assert.match(bodyReader, /Number\(declaredLength\) > maxBytes/);
  assert.match(bodyReader, /total > maxBytes/);
  assert.match(bodyReader, /await reader\.cancel\(\)/);
});

test("JaaS status reports only public key metadata and requires valid configured credentials", () => {
  const statusStart = edge.indexOf('if (action === "status")');
  const tokenStart = edge.indexOf('if (!appId || !keyId || !privateKey)', statusStart);
  assert.ok(statusStart >= 0 && tokenStart > statusStart);
  const statusBlock = edge.slice(statusStart, tokenStart);
  assert.match(statusBlock, /inspectJaasPrivateKey\(privateKey, true\)/);
  assert.match(statusBlock, /keyDiagnostics\.keySizeBits === 4096/);
  assert.match(statusBlock, /publicKeyFingerprint/);
  assert.ok(!statusBlock.includes("return json({ privateKey"));
  assert.match(edge, /if \(keySizeBits !== 4096\) throw new Error/);
});

test("JaaS JWT issuance is limited to accepted, unexpired sessions and their participants", () => {
  assert.match(edge, /session\.caller_id !== user\.id && session\.callee_id !== user\.id/);
  assert.match(edge, /session\.status !== "accepted"/);
  assert.match(edge, /session\.expires_at/);
  assert.match(edge, /call_session_token_eligible/);
  assert.ok(edge.includes("!/^Malachite-[a-f0-9]{32}$/i.test(session.room)"));
  assert.match(edge, /Math\.min\(now \+ 7200, sessionExpiry\)/);
});

test("JaaS JWTs disable privileged conference features and use RS256", () => {
  assert.match(edge, /alg: "RS256"/);
  assert.match(edge, /livestreaming: false/);
  assert.match(edge, /recording: false/);
  assert.match(edge, /transcription: false/);
  assert.match(edge, /"file-upload": false/);
  assert.match(edge, /moderator: "false"/);
  assert.match(edge, /RSASSA-PKCS1-v1_5/);
  assert.match(keyDiagnostics, /modulusLength/);
});

test("browser call provider remains fail-closed until the authenticated status check confirms it", () => {
  assert.match(calls, /var CALL_PROVIDER_ENABLED=false/);
  assert.match(calls, /data\.enabled===true&&data\.configured===true/);
  assert.match(calls, /JAAS_PUBLIC_APP_ID=result\.data\.app_id/);
  assert.match(calls, /Les appels audio et vidéo ne sont pas encore activés/);
});

test("diagnostics do not intentionally log private keys or signed JWTs", () => {
  assert.doesNotMatch(edge, /console\.(?:log|info|warn|error)\([^\n]*(?:privateKey|jwt)\s*[,)]/);
  assert.match(edge, /JaaS key diagnostics/);
  assert.match(edge, /JaaS JWT signing failed/);
});
