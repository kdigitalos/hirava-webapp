"use client";

// Organization Setup dashboard in the prototype language (new screens/organization.html family):
// `ph` header with the record actions, KPI strip from the API stats, paired chart/table cards,
// pop-ups in HvDialog. Data, API calls and validation are unchanged.

import { useCallback, useEffect, useMemo, useState } from "react";

import { HvDialog } from "@/features/hr-operations/hv-kit";
import { HvIcon } from "@/features/hv/HvIcon";

import type {
  CostCenterRow,
  DepartmentSlice,
  DesignationBar,
  HealthItem,
  HierarchyNode,
  LocationBar,
  RecentChange,
  Stat,
} from "./mock-data";
import { ConfigHealth } from "./config-health";
import { CostCenterTable } from "./cost-center-table";
import { DashboardStatCard } from "./dashboard-stat-card";
import { DepartmentDonut } from "./department-donut";
import { DesignationBars } from "./designation-bars";
import { HierarchySnapshot } from "./hierarchy-snapshot";
import { LocationBars } from "./location-bars";

type DashboardPayload = {
  stats: Stat[];
  healthItems: HealthItem[];
  hierarchy: HierarchyNode;
  departmentDistribution: DepartmentSlice[];
  locationBars: LocationBar[];
  designationBars: DesignationBar[];
  costCenters: CostCenterRow[];
  recentChanges: RecentChange[];
};

type ModalType = "location" | "designation" | "import" | "department" | null;
type DepartmentOption = { id: string; name: string; code?: string };

const EMPTY_PAYLOAD: DashboardPayload = {
  stats: [],
  healthItems: [],
  hierarchy: { id: "root", title: "Organization", subtitle: "Organization Overview", tone: "ceo", children: [] },
  departmentDistribution: [],
  locationBars: [],
  designationBars: [],
  costCenters: [],
  recentChanges: [],
};

function DashboardActionModal({
  title,
  icon,
  open,
  onClose,
  children,
  onSubmit,
  submitLabel,
  busy,
  error,
}: {
  title: string;
  icon: string;
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  onSubmit: () => void;
  submitLabel: string;
  busy: boolean;
  error: string | null;
}) {
  if (!open) return null;
  return (
    <HvDialog
      page="organization"
      icon={icon}
      title={title}
      label={title}
      onClose={() => {
        if (!busy) onClose();
      }}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="button" className="btn primary" onClick={onSubmit} disabled={busy}>
            {busy ? "Saving..." : submitLabel}
          </button>
        </>
      }
    >
      {children}
      {error ? <div role="alert" className="info red" style={{ marginTop: 14 }}><HvIcon name="alert" />{error}</div> : null}
    </HvDialog>
  );
}

export function OrganizationSetupDashboardClient() {
  const [data, setData] = useState<DashboardPayload>(EMPTY_PAYLOAD);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalType>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);

  const [locationForm, setLocationForm] = useState({ name: "", city: "", state: "", country: "India" });
  const [departmentForm, setDepartmentForm] = useState({ name: "", code: "", description: "" });
  const [designationForm, setDesignationForm] = useState({ departmentId: "", title: "", hierarchyLevel: "Mid-level", description: "" });
  const [importJson, setImportJson] = useState(
    JSON.stringify(
      {
        locations: [{ name: "Pune Office", city: "Pune", state: "Maharashtra", country: "India" }],
        departments: [{ name: "Operations", code: "OPS" }],
        designations: [{ departmentCodeOrName: "OPS", title: "Operations Manager", hierarchyLevel: "Senior" }],
      },
      null,
      2,
    ),
  );

  const load = useCallback(async () => {
    const res = await fetch("/api/organization/setup-dashboard", { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to load dashboard");
    const json = (await res.json()) as DashboardPayload;
    setData(json);
  }, []);

  const loadDepartments = useCallback(async () => {
    const res = await fetch("/api/departments", { cache: "no-store" });
    if (!res.ok) throw new Error("Could not load departments");
    const rows = (await res.json()) as Array<{ id: string; name: string; code?: string }>;
    setDepartments(rows.map((r) => ({ id: r.id, name: r.name, code: r.code })));
  }, []);

  useEffect(() => {
    let cancelled = false;
    void load()
      .then(() => {
        if (!cancelled) setError(null);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load organization setup dashboard.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [load]);

  useEffect(() => {
    if (modal !== "designation") return;
    void loadDepartments().catch(() => setModalError("Could not load departments"));
  }, [modal, loadDepartments]);

  const isBusy = busyAction !== null;

  async function runAction(payload: unknown, label: string) {
    setBusyAction(label);
    setModalError(null);
    try {
      const res = await fetch("/api/organization/setup-dashboard/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(j?.error ?? "Action failed");
      }
      await load();
      setModal(null);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Action failed";
      setModalError(msg);
    } finally {
      setBusyAction(null);
    }
  }

  const openModal = (next: ModalType) => {
    setModalError(null);
    setModal(next);
  };

  const handleAddLocation = () => {
    if (!locationForm.name.trim() || !locationForm.city.trim() || !locationForm.state.trim() || !locationForm.country.trim()) {
      setModalError("Please fill all required location fields.");
      return;
    }
    void runAction(
      {
        action: "addLocation",
        name: locationForm.name.trim(),
        city: locationForm.city.trim(),
        state: locationForm.state.trim(),
        country: locationForm.country.trim(),
      },
      "location",
    );
  };

  const handleCreateDepartment = () => {
    if (!departmentForm.name.trim()) {
      setModalError("Department name is required.");
      return;
    }
    void runAction(
      {
        action: "createDepartment",
        name: departmentForm.name.trim(),
        code: departmentForm.code.trim() || undefined,
        description: departmentForm.description.trim() || undefined,
      },
      "department",
    );
  };

  const handleAddDesignation = () => {
    if (!designationForm.departmentId || !designationForm.title.trim()) {
      setModalError("Department and designation title are required.");
      return;
    }
    void runAction(
      {
        action: "addDesignation",
        departmentId: designationForm.departmentId,
        title: designationForm.title.trim(),
        hierarchyLevel: designationForm.hierarchyLevel.trim() || undefined,
        description: designationForm.description.trim() || undefined,
      },
      "designation",
    );
  };

  const handleImportStructure = () => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(importJson);
    } catch {
      setModalError("Import JSON is invalid.");
      return;
    }
    void runAction({ action: "importStructure", structure: parsed }, "import");
  };

  const departmentOptions = useMemo(
    () => departments.map((d) => ({ value: d.id, label: d.code ? `${d.name} (${d.code})` : d.name })),
    [departments],
  );

  return (
    <>
      <div className="ph">
        <div>
          <h1>Organizational Setup Dashboard</h1>
        </div>
        <div className="actions">
          <button type="button" className="btn" disabled={isBusy} onClick={() => openModal("location")}>
            <HvIcon name="plus" />
            Add Location
          </button>
          <button type="button" className="btn" disabled={isBusy} onClick={() => openModal("designation")}>
            <HvIcon name="plus" />
            Add Designation
          </button>
          <button type="button" className="btn" disabled={isBusy} onClick={() => openModal("import")}>
            <HvIcon name="upload" />
            Import Structure
          </button>
          <button type="button" className="btn primary" disabled={isBusy} onClick={() => openModal("department")}>
            <HvIcon name="plus" />
            Create Department
          </button>
        </div>
      </div>

      {loading ? <div className="empty"><HvIcon name="clock" />Loading dashboard...</div> : null}
      {error ? <div className="info amber"><HvIcon name="alert" />{error}</div> : null}

      {data.stats.length > 0 ? (
        <div className="kpis">
          {data.stats.map((stat) => (
            <DashboardStatCard key={stat.key} stat={stat} />
          ))}
        </div>
      ) : null}

      <div className="grid g12">
        <ConfigHealth items={data.healthItems} />
        <HierarchySnapshot root={data.hierarchy} />
        <DepartmentDonut slices={data.departmentDistribution} />
        <LocationBars bars={data.locationBars} />
        <DesignationBars bars={data.designationBars} />
        <CostCenterTable rows={data.costCenters} />
      </div>

      <DashboardActionModal
        title="Add Location"
        icon="pin"
        open={modal === "location"}
        onClose={() => setModal(null)}
        onSubmit={handleAddLocation}
        submitLabel="Create Location"
        busy={busyAction === "location"}
        error={modal === "location" ? modalError : null}
      >
        <div className="form">
          <div className="f full">
            <input className="input" aria-label="Location name" value={locationForm.name} onChange={(e) => setLocationForm((p) => ({ ...p, name: e.target.value }))} placeholder="Location name *" />
          </div>
          <div className="f">
            <input className="input" aria-label="City" value={locationForm.city} onChange={(e) => setLocationForm((p) => ({ ...p, city: e.target.value }))} placeholder="City *" />
          </div>
          <div className="f">
            <input className="input" aria-label="State" value={locationForm.state} onChange={(e) => setLocationForm((p) => ({ ...p, state: e.target.value }))} placeholder="State *" />
          </div>
          <div className="f full">
            <input className="input" aria-label="Country" value={locationForm.country} onChange={(e) => setLocationForm((p) => ({ ...p, country: e.target.value }))} placeholder="Country *" />
          </div>
        </div>
      </DashboardActionModal>

      <DashboardActionModal
        title="Create Department"
        icon="layers"
        open={modal === "department"}
        onClose={() => setModal(null)}
        onSubmit={handleCreateDepartment}
        submitLabel="Create Department"
        busy={busyAction === "department"}
        error={modal === "department" ? modalError : null}
      >
        <div className="form">
          <div className="f">
            <input className="input" aria-label="Department name" value={departmentForm.name} onChange={(e) => setDepartmentForm((p) => ({ ...p, name: e.target.value }))} placeholder="Department name *" />
          </div>
          <div className="f">
            <input className="input" aria-label="Department code" value={departmentForm.code} onChange={(e) => setDepartmentForm((p) => ({ ...p, code: e.target.value }))} placeholder="Department code (optional)" />
          </div>
          <div className="f full">
            <textarea aria-label="Description" value={departmentForm.description} onChange={(e) => setDepartmentForm((p) => ({ ...p, description: e.target.value }))} placeholder="Description (optional)" rows={3} />
          </div>
        </div>
      </DashboardActionModal>

      <DashboardActionModal
        title="Add Designation"
        icon="brief"
        open={modal === "designation"}
        onClose={() => setModal(null)}
        onSubmit={handleAddDesignation}
        submitLabel="Create Designation"
        busy={busyAction === "designation"}
        error={modal === "designation" ? modalError : null}
      >
        <div className="form">
          <div className="f full">
            <select className="input" aria-label="Department" value={designationForm.departmentId} onChange={(e) => setDesignationForm((p) => ({ ...p, departmentId: e.target.value }))}>
              <option value="">Select Department *</option>
              {departmentOptions.map((d) => (
                <option key={d.value} value={d.value}>{d.label}</option>
              ))}
            </select>
          </div>
          <div className="f">
            <input className="input" aria-label="Designation title" value={designationForm.title} onChange={(e) => setDesignationForm((p) => ({ ...p, title: e.target.value }))} placeholder="Designation title *" />
          </div>
          <div className="f">
            <input className="input" aria-label="Hierarchy level" value={designationForm.hierarchyLevel} onChange={(e) => setDesignationForm((p) => ({ ...p, hierarchyLevel: e.target.value }))} placeholder="Hierarchy level (e.g. Mid-level)" />
          </div>
          <div className="f full">
            <textarea aria-label="Description" value={designationForm.description} onChange={(e) => setDesignationForm((p) => ({ ...p, description: e.target.value }))} placeholder="Description (optional)" rows={3} />
          </div>
        </div>
      </DashboardActionModal>

      <DashboardActionModal
        title="Import Structure (JSON)"
        icon="upload"
        open={modal === "import"}
        onClose={() => setModal(null)}
        onSubmit={handleImportStructure}
        submitLabel="Import"
        busy={busyAction === "import"}
        error={modal === "import" ? modalError : null}
      >
        <div className="f">
          <textarea
            aria-label="Structure JSON"
            value={importJson}
            onChange={(e) => setImportJson(e.target.value)}
            rows={12}
            style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: 12 }}
          />
        </div>
      </DashboardActionModal>
    </>
  );
}
