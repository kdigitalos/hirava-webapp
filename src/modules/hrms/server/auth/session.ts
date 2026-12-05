import { backendResponse } from "@/lib/backend";
import { getAuth0Client } from "@/lib/auth0";
export async function getSessionOrNull() {
  const auth0 = getAuth0Client();
  if (auth0) return auth0.getSession();
  const response = await backendResponse("/api/v1/auth/me");
  if (response.status === 401) return null;
  if (!response.ok) throw new Error("Sign-in service unavailable");
  const user = await response.json() as { id: string; auth_subject: string | null; email: string; name: string; role: string };
  return { user: { sub: user.auth_subject || `local|${user.id}`, email: user.email, name: user.name, role: user.role, picture: undefined as string | undefined } };
}
