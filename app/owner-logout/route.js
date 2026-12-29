import { NextResponse } from "next/server";

export async function GET(request) {
  const response = NextResponse.redirect(new URL("/owner-login", request.url), 303);
  response.cookies.set("malachite_owner_session", "", {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/",
    maxAge: 0
  });
  response.headers.set("Cache-Control", "no-store");
  // Clear only HTTP cache; never clear localStorage, IndexedDB or member Supabase sessions.
  response.headers.set("Clear-Site-Data", '"cache"');
  return response;
}
