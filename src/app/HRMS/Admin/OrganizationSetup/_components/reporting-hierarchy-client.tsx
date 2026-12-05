"use client";

// Reporting Hierarchy: ph header, KPI strip and the org chart inside one full-width card with a toolbar.

import { useCallback, useEffect, useMemo, useState } from "react";

import Link from "next/link";

import { toast } from "@/lib/toast";
import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp } from "@/features/hv/primitives";
import { Empty, kit } from "@/features/hr-operations/hv-kit";

import { AddReportModal } from "./add-report-modal";
import { OrgChart } from "./org-chart";
import type {
  DepartmentOption,
  OrgNode,
  ReportingHierarchyPayload,
  ReportingHierarchyStats,
} from "./reporting-hierarchy-types";

function nodeMatchesText(node: OrgNode, term: string): boolean {
  if (!term) return true;
  const t = term.toLowerCase();
  return (
    node.name.toLowerCase().includes(t) ||
    (node.email ?? "").toLowerCase().includes(t) ||
    node.department.toLowerCase().includes(t) ||
    node.designation.toLowerCase().includes(t)
  );
}

function buildFiltered(
  node: OrgNode,
  term: string,
  dept: string,
  ancestorMatched: boolean,
  matchIds: Set<string>,
): OrgNode | null {
  const selfMatch = nodeMatchesText(node, term) && (dept === "all" || node.department === dept);
  if (selfMatch) matchIds.add(node.id);

  const children = node.children
    .map((c) => buildFiltered(c, term, dept, ancestorMatched || selfMatch, matchIds))
    .filter((c): c is OrgNode => c !== null);

  const include = selfMatch || ancestorMatched || children.length > 0;
  if (!include) return null;
  return { ...node, children };
}

function reorderInForest(
  roots: OrgNode[],
  parentId: string | null,
  orderedIds: string[],
): OrgNode[] {
  if (parentId === null) {
    return applyOrder(roots, orderedIds);
  }
  const walk = (nodes: OrgNode[]): OrgNode[] =>
    nodes.map((n) => {
      if (n.id === parentId) {
        return { ...n, children: applyOrder(n.children, orderedIds) };
      }
      return n.children.length ? { ...n, children: walk(n.children) } : n;
    });
  return walk(roots);
}

function applyOrder(nodes: OrgNode[], orderedIds: string[]): OrgNode[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const next = orderedIds.map((id) => byId.get(id)).filter((n): n is OrgNode => Boolean(n));
  // Preserve any nodes not present in orderedIds (defensive).
  for (const n of nodes) if (!orderedIds.includes(n.id)) next.push(n);
  return next;
}

export function ReportingHierarchyClient() {
  const [stats, setStats] = useState<ReportingHierarchyStats | null>(null);
  const [roots, setRoots] = useState<OrgNode[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [departmentOptions, setDepartmentOptions] = useState<DepartmentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [term, setTerm] = useState("");
  const [dept, setDept] = useState("all");
  const [addParent, setAddParent] = useState<OrgNode | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/reporting-hierarchy", {
        credentials: "include",
        cache: "no-store",
      });
      const text = await res.text();
      let data: unknown = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        throw new Error(text?.slice(0, 200) || `Failed (${res.status})`);
      }
      if (!res.ok) {
        const err =
          typeof data === "object" && data && "error" in data
            ? String((data as { error: string }).error)
            : "";
        throw new Error(err || `Failed (${res.status})`);
      }
      const d = data as ReportingHierarchyPayload;
      setStats(d.stats);
      setRoots(d.roots);
      setDepartments(d.departments);
      setDepartmentOptions(d.departmentOptions ?? []);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not load reporting hierarchy");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const onToggle = useCallback((id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const onReorder = useCallback(
    async (parentId: string | null, orderedIds: string[]) => {
      setRoots((prev) => reorderInForest(prev, parentId, orderedIds));
      try {
        const res = await fetch("/api/reporting-hierarchy/reorder", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ parentId, orderedIds }),
        });
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        if (!res.ok) throw new Error(j.error || "Failed to save order");
        toast.success("Reporting hierarchy updated successfully");
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Failed to save order");
        await load();
      }
    },
    [load],
  );

  const onCreated = useCallback(
    async (parentId: string) => {
      setCollapsed((prev) => {
        if (!prev.has(parentId)) return prev;
        const next = new Set(prev);
        next.delete(parentId);
        return next;
      });
      await load();
    },
    [load],
  );

  const onRemove = useCallback(
    async (node: OrgNode) => {
      const message =
        node.directReportCount > 0
          ? `Remove ${node.name}? This permanently deletes the employee. Their ${node.directReportCount} report${node.directReportCount === 1 ? "" : "s"} will move up to ${node.name}'s manager.`
          : `Remove ${node.name}? This permanently deletes the employee from the system.`;
      if (!window.confirm(message)) return;
      try {
        const res = await fetch(`/api/reporting-hierarchy/employees/${node.id}`, {
          method: "DELETE",
          credentials: "include",
        });
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        if (!res.ok) {
          throw new Error(data.error || `Failed (${res.status})`);
        }
        toast.success(`${node.name} removed`);
        await load();
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Could not remove employee");
      }
    },
    [load],
  );

  const filtering = term.trim() !== "" || dept !== "all";

  const { filteredRoots, highlightIds } = useMemo(() => {
    if (!filtering) return { filteredRoots: roots, highlightIds: new Set<string>() };
    const matchIds = new Set<string>();
    const filtered = roots
      .map((r) => buildFiltered(r, term.trim(), dept, false, matchIds))
      .filter((r): r is OrgNode => r !== null);
    return { filteredRoots: filtered, highlightIds: matchIds };
  }, [roots, term, dept, filtering]);

  const kpis = [
    { label: "Total Employees", icon: "users", tone: "", value: stats?.totalEmployees ?? 0 },
    { label: "Departments", icon: "building", tone: "ic-blue", value: stats?.departments ?? 0 },
    { label: "Managers", icon: "brief", tone: "ic-green", value: stats?.managers ?? 0 },
    { label: "Hierarchy Levels", icon: "layers", tone: "ic-amber", value: stats?.hierarchyLevels ?? 0 },
  ];

  return (
    <>
      <div className="ph">
        <div>
          <span className="crumb"><Link href="/Admin/OrganizationSetup/dashboard">Organization Setup</Link> / <b>Reporting Hierarchy</b></span>
          <h1>Reporting Hierarchy</h1>
          <p>Interactive organizational chart showing reporting structure</p>
        </div>
      </div>

      <div className="kpis">
        {kpis.map((k) => (
          <div key={k.label} className="card kpi lift">
            <div className="k-top"><span className={`k-ico ${k.tone}`.trim()}><HvIcon name={k.icon} /></span>{k.label}</div>
            <div className="k-val">{loading ? "—" : <CountUp value={k.value} />}</div>
          </div>
        ))}
      </div>

      <section className="card flush">
        <div className="toolbar">
          <div className="in-ico" style={{ flex: "1 1 280px", minWidth: 220 }}>
            <HvIcon name="search" />
            <input
              className="input"
              style={{ width: "100%" }}
              type="search"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search employee by name, email, department or designation....."
              aria-label="Search employees"
            />
          </div>
          <select className="input" value={dept} onChange={(e) => setDept(e.target.value)} aria-label="Department">
            <option value="all">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <span className={kit.right} />
          <span className="chip blue dot">Drag to reorder</span>
          <span className="chip green dot">Click to expand/collapse</span>
        </div>

        <div style={{ overflowX: "auto", padding: "10px 20px 26px", borderTop: "1px solid #f0eef6" }}>
          {loading ? (
            <Empty icon="clock">Loading organization chart…</Empty>
          ) : (
            <OrgChart
              roots={filtering ? filteredRoots : roots}
              collapsed={collapsed}
              onToggle={onToggle}
              filtering={filtering}
              highlightIds={highlightIds}
              reorderEnabled
              onReorder={onReorder}
              onAddChild={setAddParent}
              onRemove={onRemove}
            />
          )}
        </div>
      </section>

      <AddReportModal
        parent={addParent}
        departmentOptions={departmentOptions}
        onClose={() => setAddParent(null)}
        onCreated={onCreated}
      />
    </>
  );
}
