import "server-only";
import { cookies, headers as requestHeaders } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth0Client } from "@/lib/auth0";

export const SESSION_COOKIE = "hirava_new_session";
export function apiOrigin(): string {
  return (process.env.HIRAVA_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
}
export async function accessToken(): Promise<string | null> {
  const auth0 = getAuth0Client();
  if (auth0) {
    try { return (await auth0.getAccessToken()).token; } catch { return null; }
  }
  return (await cookies()).get(SESSION_COOKIE)?.value ?? null;
}
export async function backendResponse(path: string, init: RequestInit = {}): Promise<Response> {
  if (!path.startsWith("/api/") || path.includes("..") || path.includes("\\")) throw new Error("Invalid API path");
  const token = await accessToken();
  const headers = new Headers(init.headers);
  if (token) headers.set("authorization", `Bearer ${token}`);
  return fetch(apiOrigin() + path, { ...init, headers, cache: "no-store", redirect: "manual" });
}
export async function backendData<T>(path: string): Promise<T> {
  const response = await backendResponse(path);
  if (response.status === 401) {
    const pathname = (await requestHeaders()).get("x-pathname") || "/systems";
    redirect(`/login?reason=session-expired&returnTo=${encodeURIComponent(pathname)}`);
  }
  if (!response.ok) throw new Error(`Application data unavailable (${response.status})`);
  return response.json() as Promise<T>;
}
export async function viewData<T>(name: string, query?: Record<string, string>): Promise<T> {
  return backendData<T>(`/api/views/${name}${query ? "?" + new URLSearchParams(query) : ""}`);
}
