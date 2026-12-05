import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { backendResponse } from "./backend";

export async function requireSession() {
  const response = await backendResponse("/api/v1/auth/me");
  if (response.status === 401) {
    const pathname = (await headers()).get("x-pathname") || "/systems";
    redirect(`/login?reason=session-expired&returnTo=${encodeURIComponent(pathname)}`);
  }
  if (!response.ok) throw new Error("Sign-in service temporarily unavailable. Please retry.");
}
