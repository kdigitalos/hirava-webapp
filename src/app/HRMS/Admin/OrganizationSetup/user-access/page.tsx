import type { Metadata } from "next";
import { AccountWorkspace } from "@/features/auth/AccountWorkspace";

export const metadata: Metadata = {
  title: "Account Access",
};

/** Native identity administration with an explicit employee-directory link. */
export default function UserAccessRedirectPage() {
  return <AccountWorkspace />;
}
