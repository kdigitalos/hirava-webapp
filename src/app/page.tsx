import type { Metadata } from "next";

import { LoginScreen } from "./_components/LoginScreen";

export const metadata: Metadata = {
  title: "Login — Hirava RMS & HRMS Platform",
  description:
    "Sign in to your Hirava Recruitment and Human Resource Management Systems account.",
};

export default function LandingPage() {
  return <LoginScreen />;
}
