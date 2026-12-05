import { NextRequest, NextResponse } from "next/server";
import { publicUrl } from "@/lib/public-url";
export function GET(request: NextRequest) {
  const url = publicUrl("/login", request);
  const returnTo = request.nextUrl.searchParams.get("returnTo");
  if (returnTo?.startsWith("/") && !returnTo.startsWith("//") && !returnTo.includes("\\")) url.searchParams.set("returnTo", returnTo);
  return NextResponse.redirect(url);
}
