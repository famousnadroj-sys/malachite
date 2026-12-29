import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { registerOwnerSession } from "../../../../lib/owner-session-registry.js";

export const runtime = "nodejs";
const COOKIE = "malachite_owner_session";
const SESSION_MS = 30 * 60 * 1000;

function equalSecret(received, expected) {
  const a = Buffer.from(String(received));
  const b = Buffer.from(String(expected));
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function POST(request) {
  const requestUrl = new URL(request.url);
  const publicHost = request.headers.get("host") || requestUrl.host;
  const forwardedProto = (request.headers.get("x-forwarded-proto") || requestUrl.protocol.slice(0, -1)).split(",")[0].trim();
  const expectedOrigin = forwardedProto + "://" + publicHost;
  if (request.headers.get("origin") !== expectedOrigin) {
    return new Response("Forbidden", { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  const ownerUser = process.env.MALACHITE_OWNER_USER || "";
  const ownerPassword = process.env.MALACHITE_OWNER_PASSWORD || "";
  const sessionSecret = process.env.MALACHITE_OWNER_SESSION_SECRET || "";
  if (!ownerUser || !ownerPassword || sessionSecret.length < 32) {
    return new Response("Owner authentication is not configured", { status: 503, headers: { "Cache-Control": "no-store" } });
  }

  const form = await request.formData();
  const username = String(form.get("username") || "");
  const password = String(form.get("password") || "");
  if (!equalSecret(username, ownerUser) || !equalSecret(password, ownerPassword)) {
    const failed = new URL("/owner-login", request.url);
    failed.searchParams.set("error", "1");
    const response = NextResponse.redirect(failed, 303);
    response.headers.set("Cache-Control", "no-store");
    return response;
  }

  const expiresAt = Date.now() + SESSION_MS;
  const jti = randomBytes(32).toString("hex");
  if (!(await registerOwnerSession(jti, expiresAt))) {
    return new Response("Owner session registry unavailable", {
      status: 503,
      headers: { "Cache-Control": "no-store", "Retry-After": "5" }
    });
  }
  const payload = ownerUser + "|" + String(expiresAt) + "|" + jti;
  const encoded = Buffer.from(payload, "utf8").toString("base64url");
  const signature = createHmac("sha256", sessionSecret).update(payload).digest("base64url");
  const token = encoded + "." + signature;
  const next = String(form.get("next") || "/index.html");
  const destination = next.startsWith("/") && !next.startsWith("//") && !next.includes(String.fromCharCode(92)) ? next : "/index.html";
  const response = NextResponse.redirect(new URL(destination, request.url), 303);
  response.cookies.set(COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_MS / 1000
  });
  response.headers.set("Cache-Control", "no-store");
  return response;
}
