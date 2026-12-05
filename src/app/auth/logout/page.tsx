"use client";
import { useState } from "react";
export default function LogoutPage() {
  const [error, setError] = useState("");
  return <main className="mx-auto max-w-md p-8"><h1 data-ui="title" className="text-xl font-semibold">Sign out of Hirava</h1>
    <button data-ui="button" data-variant="primary" className="mt-6 rounded-lg bg-indigo-600 px-4 py-2 text-white" onClick={async () => {
      try {
        const response = await fetch("/api/local-session", { method: "DELETE" });
        if (!response.ok) throw new Error();
        location.assign("/login");
      } catch { setError("Unable to sign out. Please try again."); }
    }}>Sign out</button>{error && <p role="alert">{error}</p>}
  </main>;
}
