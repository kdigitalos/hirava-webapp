import { viewData } from "@/lib/backend";
import type { Role, RolesStats } from "@/app/Admin/OrganizationSetup/_components/mock-data";
export async function listOrganizationRolesForUi() { return viewData<{ roles: Role[]; stats: RolesStats }>("organization-roles"); }
