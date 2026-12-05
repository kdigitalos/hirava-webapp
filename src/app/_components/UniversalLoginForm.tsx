"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

const safeReturn = (value: string | null | undefined) =>
  value && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : "/systems";

const MailIcon = () => (
  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
  </svg>
);
const LockIcon = () => (
  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
  </svg>
);

const field = "w-full rounded-full border border-slate-200 bg-white/90 py-3 pl-12 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/15";

/**
 * The one sign-in card. With Auth0 configured, the button opens Auth0's hosted login (which asks for the password);
 * without it, email and password sign in through the API's local login.
 */
export function UniversalLoginForm({ auth0, returnTo, recovering = false }: { auth0: boolean; returnTo?: string; recovering?: boolean }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const destination = safeReturn(returnTo);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true); setError("");
    if (auth0) {
      const params = new URLSearchParams({ returnTo: destination });
      if (recovering) params.set("prompt", "login");
      if (email.trim()) params.set("login_hint", email.trim());
      location.assign(`/auth/login?${params.toString()}`);
      return;
    }
    try {
      const response = await fetch("/api/local-session", {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: email.trim(), password }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) { setError(typeof result.error === "string" ? result.error : "Sign-in failed. Check your email and password."); return; }
      location.assign(destination);
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div data-ui="surface" className="relative z-10 w-full max-w-md overflow-hidden rounded-[2rem] border border-white/60 bg-white/85 p-6 sm:p-8 shadow-2xl shadow-slate-900/15 backdrop-blur-xl transition-all scrollbar-hidden">
      <div className="flex flex-col items-center justify-center text-center">
        <div className="flex items-center gap-3">
          <Image src="/brand/hirava-reference.png" alt="" width={68} height={40} priority className="h-10 w-auto" />
          <span className="text-3xl font-bold tracking-tight text-slate-900">Hirava</span>
        </div>
        <p className="mt-3 text-sm text-slate-500">Sign in to your recruitment and HR workspace.</p>
      </div>

      {recovering && (
        <p role="status" className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          We could not verify your session. Sign in again to continue. If this keeps happening, ask your administrator to check that your account is active.
        </p>
      )}

      <form onSubmit={handleLogin} className="mt-6 flex flex-col gap-4">
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-xs font-bold text-slate-700">Email</label>
          <div className="relative flex items-center">
            <span className="pointer-events-none absolute left-4.5 text-slate-400"><MailIcon /></span>
            <input data-ui="field" id="login-email" type="email" autoComplete="username" required={!auth0} value={email}
              onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email" className={`${field} pr-5`} />
          </div>
        </div>

        {!auth0 && (
          <div>
            <label htmlFor="login-password" className="mb-1.5 block text-xs font-bold text-slate-700">Password</label>
            <div className="relative flex items-center">
              <span className="pointer-events-none absolute left-4.5 text-slate-400"><LockIcon /></span>
              <input data-ui="field" id="login-password" type={showPassword ? "text" : "password"} autoComplete="current-password" required
                value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" className={`${field} pr-12`} />
              <button data-ui="button" type="button" onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 text-slate-400 transition hover:text-slate-600" aria-label={showPassword ? "Hide password" : "Show password"}>
                {showPassword ? (
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858-5.908a10.025 10.025 0 014.122-1.063c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21M3 3l18 18" /></svg>
                ) : (
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                )}
              </button>
            </div>
          </div>
        )}

        {auth0 && (
          <div className="flex justify-end text-xs">
            <Link href={`/auth/login?returnTo=${encodeURIComponent(destination)}&screen_hint=reset_password`}
              className="font-semibold text-indigo-500 transition hover:text-indigo-700 hover:underline">Forgot password?</Link>
          </div>
        )}

        {error && <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</p>}

        <button data-ui="button" data-variant="primary" type="submit" disabled={submitting}
          className="mt-1 w-full rounded-full bg-indigo-600 py-3 text-base font-bold text-white shadow-lg shadow-indigo-500/30 transition-all hover:bg-indigo-700 active:scale-[0.99] disabled:opacity-60">
          {submitting ? "Signing in…" : recovering ? "Sign in again" : "Login"}
        </button>
      </form>

      <div className="mt-6 border-t border-slate-200/60 pt-5 text-center text-xs text-slate-600">
        <p>New company?{" "}
          <Link href="/subscription" className="font-bold text-indigo-600 transition hover:text-indigo-800 hover:underline">Register your company</Link>
        </p>
        <p className="mt-2 text-slate-500">Joining an existing company? Ask your company administrator for access.</p>
      </div>
    </div>
  );
}
