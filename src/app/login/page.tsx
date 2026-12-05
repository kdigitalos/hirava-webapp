import type { Metadata } from "next";

import { LoginScreen } from "../_components/LoginScreen";

export const metadata: Metadata = { title: "Login — Hirava RMS & HRMS Platform" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ reason?: string; returnTo?: string }> }) {
  const { reason, returnTo } = await searchParams;
  return <LoginScreen returnTo={returnTo} recovering={reason === "session-expired"} />;
}
