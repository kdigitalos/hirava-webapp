import { getSessionOrNull } from "@/server/auth/session";
export async function GET() {
  const session = await getSessionOrNull();
  return Response.json(session?.user ?? null, { status: session ? 200 : 401 });
}
