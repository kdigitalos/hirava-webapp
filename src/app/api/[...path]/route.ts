import { NextRequest } from "next/server";
import { backendResponse } from "@/lib/backend";

const MB = 1024 * 1024;
const PUBLIC_LIMIT = 3 * MB;
/** Matches MAX_RECORDING_BYTES in the backend's interview_recording.py. */
const RECORDING_LIMIT = 150 * MB;
const RECORDING_PATH = "/api/voice-interview/public/recording";
const PUBLIC_INTERVIEW = /^\/api\/voice-interview\/public\/(state|start|finish|speech|transcribe|answer|live|live-ready|recording)$/;

/**
 * The visitor's address. Only the last X-Forwarded-For entry can be trusted: the AWS load balancer appends the
 * address it received the request from; earlier entries could be sent by the visitor.
 */
function clientAddress(request: NextRequest): string | null {
  const forwarded = (request.headers.get("x-forwarded-for") || "").split(",").map(part => part.trim()).filter(Boolean);
  const value = forwarded[forwarded.length - 1];
  return value ? value.replace(/^::ffff:/, "") : null;
}

async function proxy(request: NextRequest) {
  if (!["GET", "HEAD", "OPTIONS"].includes(request.method)) {
    const allowed = new URL(process.env.APP_BASE_URL || request.url).origin;
    if (request.headers.get("origin") !== allowed) return Response.json({ error: "Invalid request origin" }, { status: 403 });
  }
  const headers = new Headers();
  const pathname = request.nextUrl.pathname;
  // Video recordings stream straight through; every other public interview call stays small.
  const isRecording = pathname === RECORDING_PATH;
  if (PUBLIC_INTERVIEW.test(pathname)) {
    for (const name of ["x-interview-token", "x-interview-turn"]) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
    const declared = request.headers.get("content-length");
    if (isRecording && request.method === "POST" && !declared) {
      return Response.json({ detail: "Send the recording with a Content-Length header." }, { status: 411 });
    }
    if (Number(declared || 0) > (isRecording ? RECORDING_LIMIT : PUBLIC_LIMIT)) {
      return Response.json({ detail: "Recording exceeds the size limit." }, { status: 413 });
    }
  }
  // Office-network attendance needs the visitor's public address. The backend trusts it only with the shared secret.
  const proxySecret = process.env.HIRAVA_PROXY_SECRET;
  const visitor = clientAddress(request);
  if (proxySecret && visitor) {
    headers.set("x-hirava-client-ip", visitor);
    headers.set("x-hirava-proxy-key", proxySecret);
  }
  for (const name of ["content-type", "accept", "range", "if-none-match"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  try {
    const hasBody = !["GET", "HEAD"].includes(request.method);
    // Stream recordings (up to 150 MB) instead of buffering them in this process.
    // Node caps the stream at the declared Content-Length checked above.
    const init: RequestInit & { duplex?: "half" } = isRecording && hasBody && request.body
      ? { method: request.method, headers, body: request.body, duplex: "half" }
      : { method: request.method, headers, body: hasBody ? await request.arrayBuffer() : undefined };
    const response = await backendResponse(pathname + request.nextUrl.search, init);
    const outgoing = new Headers({ "cache-control": "no-store" });
    for (const name of ["content-type", "content-disposition", "etag", "content-range"]) {
      const value = response.headers.get(name);
      if (value) outgoing.set(name, value);
    }
    return new Response(response.body, { status: response.status, headers: outgoing });
  } catch {
    return Response.json({ error: "The backend is temporarily unavailable" }, { status: 503 });
  }
}
export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE, proxy as HEAD };
