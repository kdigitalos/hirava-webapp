import { NextRequest, NextResponse } from "next/server";
import { apiOrigin, backendResponse, SESSION_COOKIE } from "@/lib/backend";
import { getAuth0Client } from "@/lib/auth0";

export async function POST(request: NextRequest) {
  if (getAuth0Client()) return NextResponse.json({ error: "Use Auth0 sign-in" }, { status: 404 });
  if (request.headers.get("origin") !== new URL(process.env.APP_BASE_URL || request.url).origin) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const result = await fetch(apiOrigin() + "/api/v1/auth/login", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(await request.json()), cache: "no-store",
    });
    if (!result.ok) return NextResponse.json({ error: result.status === 429 ? "Too many attempts. Try again shortly." : "Sign-in failed. Check your credentials." }, { status: result.status });
    const data = await result.json();
    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE, data.access_token, { httpOnly: true, sameSite: "lax", secure: request.nextUrl.protocol === "https:", path: "/", maxAge: data.expires_in });
    return response;
  } catch { return NextResponse.json({ error: "Sign-in service unavailable" }, { status: 503 }); }
}
export async function DELETE(request: NextRequest) {
  if (request.headers.get("origin") !== new URL(process.env.APP_BASE_URL || request.url).origin) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  await backendResponse("/api/v1/auth/logout", { method: "POST" });
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
