import { cookies, headers } from "next/headers";

import {
  ADMIN_ESS_BASE,
  EMPLOYEE_ESS_BASE,
  ESS_BASE_COOKIE,
  essBaseFromPathname,
} from "@/lib/ess-base";

/** Resolves ESS link prefix for server-rendered pages (uses `x-pathname` then cookie). */
export async function getEssBasePath(): Promise<string> {
  const h = await headers();
  const xp = h.get("x-pathname");
  if (xp) {
    return essBaseFromPathname(xp);
  }
  const jar = await cookies();
  const c = jar.get(ESS_BASE_COOKIE)?.value;
  if (c === EMPLOYEE_ESS_BASE || c === ADMIN_ESS_BASE) {
    return c;
  }
  return ADMIN_ESS_BASE;
}
