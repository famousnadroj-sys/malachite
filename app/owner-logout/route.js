import { NextResponse } from "next/server";
import { revokeOwnerSession } from "../../lib/owner-session-registry.js";

export const runtime = "nodejs";

export async function GET(request) {
  const token = request.cookies.get("malachite_owner_session")?.value || "";
  const split = token.indexOf(".");
  if (split > 0) {
    try {
      const parts = Buffer.from(token.slice(0, split), "base64url").toString("utf8").split("|");
      if (parts.length === 3 && /^[a-f0-9]{64}$/.test(parts[2]) && !(await revokeOwnerSession(parts[2]))) {
        return new Response("La révocation sécurisée est temporairement indisponible. Réessaie.", {
          status: 503,
          headers: { "Cache-Control": "no-store", "Retry-After": "5" }
        });
      }
    } catch {
      return new Response("Session propriétaire invalide", { status: 401, headers: { "Cache-Control": "no-store" } });
    }
  }
  const response = NextResponse.redirect(new URL("/owner-login", request.url), 303);
  response.cookies.set("malachite_owner_session", "", {
    httpOnly: true, secure: true, sameSite: "strict", path: "/", maxAge: 0
  });
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Clear-Site-Data", '"cache"');
  return response;
}
