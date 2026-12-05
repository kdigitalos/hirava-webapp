import Image from "next/image";
import Link from "next/link";

import { getSessionOrNull } from "@/server/auth/session";

import { UniversalLoginForm } from "./UniversalLoginForm";
import { getAuth0Client } from "@/lib/auth0";
import { initialsOr } from "@/lib/initials";

/** The one sign-in screen, used at / and /login. */
export async function LoginScreen({ returnTo, recovering = false }: { returnTo?: string; recovering?: boolean }) {
  const auth0 = !!getAuth0Client();
  const session = await getSessionOrNull();
  const user = session?.user;

  return (
    <div className="relative flex h-screen max-h-screen w-full flex-col justify-between overflow-hidden bg-[#e9ecef] scrollbar-hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
      {/* Background Graphic - Sleek Cybernetic Hand */}
      <div className="absolute inset-0 z-0">
        <Image
          src="/robot_hand_bg.png"
          alt="HIRAVA AI Platform"
          fill
          priority
          className="object-cover object-left opacity-90 sm:opacity-100"
        />
        {/* Soft gradient overlay for subtle contrast */}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-900/10 via-slate-100/20 to-slate-100/60" />
      </div>

      {/* Optional Top Bar for Authenticated User Access */}
      <header className="relative z-20 flex w-full items-center justify-between px-6 py-4 sm:px-10">
        <div className="flex items-center gap-2">
          {/* Logo is cleanly rendered in the login card */}
        </div>

        {user ? (
          <div className="flex items-center gap-3">
            <div data-ui="surface" className="flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/90 py-1.5 pl-2 pr-4 shadow-sm backdrop-blur">
              {user.picture ? (
                <img src={user.picture} alt="" className="h-7 w-7 rounded-full object-cover" />
              ) : (
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
                  {initialsOr("U", user.name || user.email).charAt(0)}
                </span>
              )}
              <span className="max-w-[140px] truncate text-xs font-medium text-slate-700 sm:max-w-[200px]">
                {user.name || user.email}
              </span>
            </div>

            <Link
              href="/systems"
              className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-md transition hover:bg-indigo-700 active:scale-[0.98]"
            >
              Open Systems &rarr;
            </Link>
          </div>
        ) : null}
      </header>

      {/* Main Centered Login Card */}
      <main className="relative z-10 flex flex-1 items-center justify-center p-4 sm:p-6 overflow-hidden">
        <UniversalLoginForm auth0={auth0} returnTo={returnTo} recovering={recovering} />
      </main>

      {/* Simple Clean Footer */}
      <footer className="relative z-10 w-full px-6 py-3 text-center">
        <p className="text-xs font-medium text-slate-500/80">
          © {new Date().getFullYear()} Hirava SaaS Platform. Human Resource &amp; Recruitment Management.
        </p>
      </footer>
    </div>
  );
}
