import type { Metadata } from "next";

import { OrganizationSetupDashboardClient } from "../_components/organization-setup-dashboard-client";

export const metadata: Metadata = {
  title: "Organizational Setup Dashboard",
};

export default function OrganizationSetupDashboardPage() {
  // Rendered inside the Organization Setup layout (`.hv` scope, data-page="organization").
  return <OrganizationSetupDashboardClient />;
}
