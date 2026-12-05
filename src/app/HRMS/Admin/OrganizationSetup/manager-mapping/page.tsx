import type { Metadata } from "next";

import { ManagerMappingClient } from "../_components/manager-mapping-client";

export const metadata: Metadata = {
  title: "Manager Mapping",
};

// Rendered inside the Organization Setup `.hv` layout; the client draws the `ph` header (with the crumb).
export default function ManagerMappingPage() {
  return <ManagerMappingClient />;
}
