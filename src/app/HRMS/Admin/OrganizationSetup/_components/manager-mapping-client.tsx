"use client";

// Manager Mapping: header, KPI strip and table card in the prototype language (new screens/organization.html).

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "@/lib/toast";
import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp } from "@/features/hv/primitives";

import { ManagerMappingTable } from "./manager-mapping-table";
import type { ManagerMappingRow, ManagerOption, ManagerMappingStats } from "./manager-mapping-types";

export function ManagerMappingClient() {
  const [stats, setStats] = useState<ManagerMappingStats | null>(null);
  const [rows, setRows] = useState<ManagerMappingRow[]>([]);
  const [managers, setManagers] = useState<ManagerOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [bulkManagerId, setBulkManagerId] = useState<string>("");
  const [assigning, setAssigning] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/manager-mapping", { credentials: "include", cache: "no-store" });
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
      const d = data as {
        stats: ManagerMappingStats;
        rows: ManagerMappingRow[];
        managerOptions: ManagerOption[];
      };
      setStats(d.stats);
      setRows(d.rows);
      setManagers(d.managerOptions);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not load manager mapping");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const onDownloadTemplate = () => {
    const a = document.createElement("a");
    a.href = "/api/manager-mapping/template";
    a.download = "manager-mapping-template.xlsx";
    a.click();
  };

  const onUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setImporting(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/manager-mapping/import", {
        method: "POST",
        credentials: "include",
        body: fd,
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        updated?: number;
        failed?: number;
      };
      if (!res.ok) {
        throw new Error(data.error || `Failed (${res.status})`);
      }
      toast.success(`Import complete: ${data.updated ?? 0} row(s) updated, ${data.failed ?? 0} failed.`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Import failed");
    } finally {
      setImporting(false);
    }
  };

  const onAssign = async (employeeId: string, managerId: string | null) => {
    setAssigning(true);
    try {
      const res = await fetch("/api/manager-mapping/bulk", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeIds: [employeeId], managerId }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Update failed");
      }
      await load();
      toast.success("Manager mapping updated successfully");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Update failed");
      await load();
    } finally {
      setAssigning(false);
    }
  };

  const onBulkApply = async (selectedIds: string[]) => {
    if (selectedIds.length === 0) {
      toast.error("Select at least one employee");
      return;
    }
    if (bulkManagerId === "") {
      toast.error("Select a manager or “Clear manager” to apply to selected employees");
      return;
    }
    const clear = bulkManagerId === "__clear__";
    setAssigning(true);
    try {
      const res = await fetch("/api/manager-mapping/bulk", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeIds: selectedIds, managerId: clear ? null : bulkManagerId }),
      });
      const j = (await res.json().catch(() => ({}))) as { error?: string; failed?: number; updated?: number };
      if (!res.ok) {
        throw new Error(j.error || "Bulk assign failed");
      }
      toast.success(
        typeof j.updated === "number"
          ? `Updated ${j.updated} employee(s)${j.failed ? `, ${j.failed} failed` : ""}.`
          : "Bulk assign completed",
      );
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Bulk assign failed");
    } finally {
      setAssigning(false);
    }
  };

  const kpis = [
    { label: "Total Employees", icon: "users", tone: "", value: stats?.totalEmployees ?? 0 },
    { label: "Mapped", icon: "check", tone: "ic-green", value: stats?.mapped ?? 0 },
    { label: "Unmapped", icon: "alert", tone: "ic-amber", value: stats?.unmapped ?? 0 },
    { label: "Managers", icon: "brief", tone: "ic-blue", value: stats?.managers ?? 0 },
  ];

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        hidden
        onChange={onUploadFile}
      />

      <div className="ph">
        <div>
          <span className="crumb"><Link href="/Admin/OrganizationSetup/dashboard">Organization Setup</Link> / <b>Manager Mapping</b></span>
          <h1>Manager Mapping</h1>
          <p>Assign reporting managers to employees</p>
        </div>
        <div className="actions">
          <button type="button" className="btn" disabled={importing} onClick={() => fileInputRef.current?.click()}>
            <HvIcon name="upload" />
            {importing ? "Uploading…" : "Upload Excel"}
          </button>
          <button type="button" className="btn" onClick={onDownloadTemplate}>
            <HvIcon name="download" />
            Export Template
          </button>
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

      <ManagerMappingTable
        rows={rows}
        managers={managers}
        loading={loading}
        onAssign={onAssign}
        bulkManagerId={bulkManagerId}
        onBulkManagerIdChange={setBulkManagerId}
        onBulkApply={onBulkApply}
        bulkBusy={assigning}
      />
    </>
  );
}
