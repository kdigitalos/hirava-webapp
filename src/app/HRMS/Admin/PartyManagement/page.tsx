import { redirect } from "next/navigation";

// Login accounts are managed in Account Access; this older placeholder route forwards there.
export default function PartyManagementPage() {
  redirect("/HRMS/Admin/OrganizationSetup/user-access");
}
