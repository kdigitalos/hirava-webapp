import type { Metadata } from "next";

import { ReportingHierarchyClient } from "../_components/reporting-hierarchy-client";

export const metadata: Metadata = {
  title: "Reporting Hierarchy",
};

// Rendered inside the Organization Setup `.hv` layout; the client draws the `ph` header (with the crumb).
export default function ReportingHierarchyPage() {
  return <ReportingHierarchyClient />;
}
