import type { Metadata } from "next";

import { CompanyProfileClient } from "./_components/company-profile-client";

export const metadata: Metadata = {
  title: "Company Profile Setup",
};

export default function CompanyProfilePage() {
  // Rendered inside the Organization Setup layout (`.hv` scope, data-page="organization").
  return <CompanyProfileClient />;
}
