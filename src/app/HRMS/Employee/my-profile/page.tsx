import { viewData } from "@/lib/backend";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getAuthLoginUrl } from "@/lib/auth-login-url";

import { EmployeeMyProfileView, type EmployeeProfileTab } from "./employee-my-profile-view";
import {
  type EmployeeProfileViewModel,
} from "./profile-view-model";

export const metadata: Metadata = {
  title: "My Profile",
};

const PROFILE_TAB_VALUES: readonly EmployeeProfileTab[] = [
  "Personal",
  "Job",
  "Document",
  "Request",
  "Asset",
  "Company policies",
];

function parseProfileTabQuery(raw: string | string[] | undefined): EmployeeProfileTab | undefined {
  const s = Array.isArray(raw) ? raw[0] : raw;
  if (typeof s !== "string") return undefined;
  const n = s.trim().toLowerCase().replace(/_/g, "-");
  if (n === "company-policies" || n === "policies") return "Company policies";
  return PROFILE_TAB_VALUES.find((t) => t.toLowerCase() === n);
}

export default async function EmployeeMyProfilePage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const params = searchParams ? await searchParams : {};
  const vm = await viewData<EmployeeProfileViewModel>("employee-profile");
  return <EmployeeMyProfileView profile={vm} initialTab={parseProfileTabQuery(params.tab)} />;
}
