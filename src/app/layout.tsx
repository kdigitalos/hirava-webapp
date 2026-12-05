import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
// Prototype design system; every rule is scoped under .hv, so loading it globally is safe.
import "@/styles/hv.css";
// Shared person-cell (.who) and ID-cell typography on top of the prototype rules.
import "@/styles/hv-people.css";
import { SessionGuard } from "@/features/auth/SessionGuard";
import { IdleLogout } from "@/features/auth/IdleLogout";
import { ClientErrorListener } from "@/features/workspace/ClientErrorListener";

// The only app typeface: same as the approved HTML prototype (new screens/).
// globals.css maps Tailwind --font-sans and body to --font-jakarta.
// Bundled locally (variable font, latin subset): next/font/google could not download it at build time.
const jakarta = localFont({
  src: "../fonts/jakarta/PlusJakartaSans-latin-var.woff2",
  variable: "--font-jakarta",
  weight: "200 800",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Hirava — HRMS & RMS",
  description: "Human Resource and Recruitment Management platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col"><SessionGuard /><IdleLogout /><ClientErrorListener />{children}</body>
    </html>
  );
}
