import { NextResponse } from "next/server";

/**
 * Browser error reports (see src/lib/client-errors.ts). Written to the web server log as one JSON line so they show
 * up in CloudWatch next to server errors. Only short, whitelisted text fields are kept.
 */
const text = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : undefined);

export async function POST(request: Request) {
  const raw = await request.text().catch(() => "");
  if (raw.length > 4096) return new NextResponse(null, { status: 413 });
  let body: Record<string, unknown> = {};
  try { body = JSON.parse(raw) as Record<string, unknown>; } catch { return new NextResponse(null, { status: 400 }); }
  console.error("[client-error]", JSON.stringify({
    source: text(body.source, 40),
    recovered: body.recovered === true,
    name: text(body.name, 80),
    message: text(body.message, 500),
    digest: text(body.digest, 80),
    stack: text(body.stack, 1200),
    path: text(body.path, 200)?.split("?")[0],
    version: text(body.version, 80),
    agent: request.headers.get("user-agent")?.slice(0, 200),
  }));
  return new NextResponse(null, { status: 204 });
}
