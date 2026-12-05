import { backendResponse } from "@/lib/backend";
import type { User } from "@/generated/prisma/client";
export async function getAppUser(): Promise<User | null> {
  const response = await backendResponse("/api/users/me");
  if (response.status === 401) return null;
  if (!response.ok) throw new Error("User account unavailable");
  return response.json();
}
