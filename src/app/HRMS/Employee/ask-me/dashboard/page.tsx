import { redirect } from "next/navigation";

/** Canonical employee Ask Me URL is `/Employee/ask-me`. */
export default function EmployeeAskMeDashboardAliasRedirect() {
  redirect("/Employee/ask-me");
}
