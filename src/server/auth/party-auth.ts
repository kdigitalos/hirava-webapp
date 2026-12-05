import { backendResponse } from "@/lib/backend";
import { rolesOf, workspaceAccess } from "@/lib/roles";
export async function getAppParty() {
  const response = await backendResponse("/api/v1/auth/me");
  if (response.status === 401) return null;
  if (!response.ok) throw new Error("User access unavailable");
  const user = await response.json() as { id: string; email: string; name: string; role: string; roles?: string[] };
  const configResponse = await backendResponse("/api/v1/configuration");
  if (!configResponse.ok) throw new Error("Module configuration unavailable");
  const config = await configResponse.json() as { modules: { rms: boolean; hrms: boolean } };
  const access = workspaceAccess(user);
  const eligible = [...(access.hrms ? ["HRMS"] : []), ...(access.rms ? ["RMS"] : [])];
  return { party: user, roles: rolesOf(user).map(role => role.toUpperCase()), modules: eligible.filter(m => m === "HRMS" ? config.modules.hrms : config.modules.rms) };
}
