import { NextResponse } from "next/server";
import { validateOwnerSession, revokeOwnerSession } from "./lib/owner-session-registry.js";

const COOKIE = "malachite_owner_session";
const SESSION_MS = 30 * 60 * 1000;
const encoder = new TextEncoder();

function bytesToBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replaceAll("+", "-").replaceAll("/", "_");
}

function base64UrlToText(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  return atob(padded);
}

async function signature(payload, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signed = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return bytesToBase64Url(new Uint8Array(signed));
}

function constantTimeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return mismatch === 0;
}

function sessionJti(token) {
  const split = token.indexOf(".");
  if (split <= 0) return "";
  try {
    const parts = base64UrlToText(token.slice(0, split)).split("|");
    return parts.length === 3 ? parts[2] : "";
  } catch {
    return "";
  }
}

async function validSession(token) {
  const secret = process.env.MALACHITE_OWNER_SESSION_SECRET || "";
  const expectedUser = process.env.MALACHITE_OWNER_USER || "";
  if (!secret || secret.length < 32 || !expectedUser || !token) return false;
  const split = token.indexOf(".");
  if (split <= 0) return false;
  try {
    const payload = base64UrlToText(token.slice(0, split));
    const signaturePart = token.slice(split + 1);
    const parts = payload.split("|");
    if (parts.length !== 3 || parts[0] !== expectedUser || !/^[a-f0-9]{64}$/.test(parts[2])) return false;
    const expiresAt = Number(parts[1]);
    if (!Number.isFinite(expiresAt) || expiresAt <= Date.now() || expiresAt > Date.now() + SESSION_MS + 60000) return false;
    if (!constantTimeEqual(signaturePart, await signature(payload, secret))) return false;
    return await validateOwnerSession(parts[2]);
  } catch {
    return false;
  }
}

function clearCookie(response) {
  response.cookies.set(COOKIE, "", {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/",
    maxAge: 0
  });
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function middleware(request) {
  const pathname = request.nextUrl.pathname;

  if (pathname === "/healthz") {
    if (request.method === "GET" || request.method === "HEAD") return NextResponse.next();
    return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD", "Cache-Control": "no-store" } });
  }

  if (pathname === "/owner-login") {
    if (request.method === "GET" || request.method === "HEAD") return NextResponse.next();
    return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD", "Cache-Control": "no-store" } });
  }

  if (pathname === "/api/owner-login") {
    if (request.method === "POST") return NextResponse.next();
    return new Response("Method not allowed", { status: 405, headers: { Allow: "POST", "Cache-Control": "no-store" } });
  }

  if (pathname === "/owner-logout") {
    const token = request.cookies.get(COOKIE)?.value || "";
    const jti = sessionJti(token);
    if (jti && !(await revokeOwnerSession(jti))) {
      return new Response("La révocation sécurisée est temporairement indisponible. Réessaie sans fermer cette session.", {
        status: 503,
        headers: { "Cache-Control": "no-store", "Retry-After": "5" }
      });
    }
    const response = NextResponse.redirect(new URL("/owner-login", request.url), 303);
    const cleared = clearCookie(response);
    // Clear only HTTP cache; preserve localStorage, IndexedDB and all member Supabase sessions.
    cleared.headers.set("Clear-Site-Data", '"cache"');
    return cleared;
  }

  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    return new Response("Bad request", { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  if (
    decodedPath.includes(String.fromCharCode(92)) ||
    decodedPath.includes(String.fromCharCode(0)) ||
    decodedPath.split("/").some((part) => part === "." || part === "..")
  ) {
    return new Response("Bad request", { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  const blocked = [
    "/owner-preview", "/supabase", "/scripts", "/android", "/.git", "/.github",
    "/.vercel", "/.render", "/.env", "/package.json", "/package-lock.json",
    "/vercel.json", "/middleware.js", "/next.config.js"
  ];
  if (blocked.some((prefix) => decodedPath === prefix || decodedPath.startsWith(prefix + "/"))) {
    return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  }

  // Framework chunks contain only the login shell; app assets remain session-protected.
  if (pathname.startsWith("/_next/static/")) return NextResponse.next();

  const token = request.cookies.get(COOKIE)?.value || "";
  if (await validSession(token)) return NextResponse.next();

  const login = new URL("/owner-login", request.url);
  login.searchParams.set("next", pathname + request.nextUrl.search);
  const response = NextResponse.redirect(login, 307);
  return clearCookie(response);
}

export const config = {
  matcher: ["/:path*"]
};
