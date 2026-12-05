import type { Metadata } from "next";

import { BranchesClient } from "./_components/branches-client";

export const metadata: Metadata = {
  title: "Branches Management",
};

export default function BranchesPage() {
  // Rendered inside the Organization Setup layout (`.hv` scope, data-page="organization").
  return <BranchesClient />;
}
