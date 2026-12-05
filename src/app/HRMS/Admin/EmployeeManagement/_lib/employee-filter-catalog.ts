/** Filter dropdowns list only the company's own departments, roles and locations (from Organization Setup and the
 * records on screen). These were sample names once; they stay as empty lists so a filter never offers a value the company
 * does not have. */
export const STATIC_DEPARTMENTS: string[] = [];

export const STATIC_ROLES: string[] = [];

export const STATIC_LOCATIONS: string[] = [];

export function mergeOptions(staticList: string[], dynamic: Iterable<string>): string[] {
  const set = new Set<string>(staticList);
  for (const v of dynamic) {
    if (v && v !== "—") set.add(v);
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}
