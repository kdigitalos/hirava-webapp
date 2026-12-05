import { redirect } from "next/navigation";

/** Lowercase `/admin` → main HR dashboard (same overview as `/admin/dashboard`). */
export default function AdminAliasPage() {
  redirect("/admin/dashboard");
}
