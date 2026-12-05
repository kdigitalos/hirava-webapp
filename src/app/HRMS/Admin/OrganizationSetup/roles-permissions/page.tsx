import type { Metadata } from "next";

import {
  permissionGuidelines,
  permissionModules,
} from "../_components/mock-data";
import { RolesPermissionsView } from "../_components/roles-permissions-view";
import { listOrganizationRolesForUi } from "@/server/organization/roles";

export const metadata: Metadata = {
  title: "User Roles & Permissions",
};

// Rendered inside the Organization Setup `.hv` layout; the view draws the `ph` header (with the crumb).
export default async function RolesPermissionsPage() {
  const { roles, stats } = await listOrganizationRolesForUi();
  const persistToApi = true;

  const viewKey = roles.map((r) => r.id).join(",");

  return (
    <RolesPermissionsView
      key={viewKey}
      stats={stats}
      modules={permissionModules}
      roles={roles}
      guidelines={permissionGuidelines}
      persistToApi={persistToApi}
    />
  );
}
