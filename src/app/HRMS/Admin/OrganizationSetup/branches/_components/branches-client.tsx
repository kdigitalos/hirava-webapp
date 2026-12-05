"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "@/lib/toast";

import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp } from "@/features/hv/primitives";

import { AddBranchDialog } from "../../_components/add-branch-dialog";
import { BranchFormModal, type BranchFormPayload } from "../../_components/branch-form-modal";

type ApiBranch = {
  id: string;
  name: string;
  code: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  description: string;
  isActive: boolean;
  branchHeadEmployeeId: string | null;
  location: string;
  head: string;
  email: string;
  phone: string;
  employees: number;
  status: "Active" | "In Active";
};

type Stats = {
  total: number;
  active: number;
  employees: number;
  countries: number;
};

function toFormPayload(b: ApiBranch): BranchFormPayload {
  return {
    id: b.id,
    name: b.name,
    code: b.code,
    street: b.street,
    city: b.city,
    state: b.state,
    zip: b.zip,
    country: b.country,
    description: b.description,
    email: b.email,
    phone: b.phone,
    isActive: b.isActive,
    branchHeadEmployeeId: b.branchHeadEmployeeId,
  };
}

export function BranchesClient() {
  const [stats, setStats] = useState<Stats>({ total: 0, active: 0, employees: 0, countries: 0 });
  const [branches, setBranches] = useState<ApiBranch[]>([]);
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [editPayload, setEditPayload] = useState<BranchFormPayload | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQ(q.trim()), 300);
    return () => window.clearTimeout(t);
  }, [q]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (debouncedQ) p.set("q", debouncedQ);
      const res = await fetch(`/api/branches?${p}`, { credentials: "include", cache: "no-store" });
      const text = await res.text();
      let data: { stats?: Stats; branches?: ApiBranch[]; error?: string; hint?: string } = {};
      try {
        data = text ? (JSON.parse(text) as typeof data) : {};
      } catch {
        throw new Error(text?.slice(0, 200) || `Failed (${res.status})`);
      }
      if (!res.ok) {
        const msg =
          typeof data.error === "string"
            ? data.hint
              ? `${data.error} (${data.hint})`
              : data.error
            : `Failed (${res.status})`;
        throw new Error(msg);
      }
      if (!data.stats || !Array.isArray(data.branches)) {
        throw new Error("Invalid response from server");
      }
      setStats(data.stats);
      setBranches(data.branches);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not load branches");
      setBranches([]);
    } finally {
      setLoading(false);
    }
  }, [debouncedQ]);

  useEffect(() => {
    void load();
  }, [load]);

  const deleteBranch = async (b: ApiBranch) => {
    if (!window.confirm(`Delete branch "${b.name}" (${b.code})? This cannot be undone.`)) return;
    setDeletingId(b.id);
    try {
      const res = await fetch(`/api/branches/${b.id}`, { method: "DELETE", credentials: "include" });
      const text = await res.text();
      let data: { error?: string } = {};
      try {
        data = text ? (JSON.parse(text) as { error?: string }) : {};
      } catch {
        throw new Error(text?.slice(0, 200) || `Failed (${res.status})`);
      }
      if (!res.ok) {
        throw new Error(typeof data.error === "string" ? data.error : `Failed (${res.status})`);
      }
      toast.success("Branch deleted successfully");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <div className="ph">
        <div>
          <nav className="crumb" aria-label="Breadcrumb">
            <Link href="/Admin/OrganizationSetup/dashboard">Organization Setup</Link> / <b>Branches</b>
          </nav>
          <h1>Branches Management</h1>
          <p>Manage your company branches and locations</p>
        </div>
        <div className="actions">
          <AddBranchDialog onCreated={() => void load()} />
        </div>
      </div>

      <div className="kpis">
        <BranchStatCard label="Total Branches" value={stats.total} icon="pin" />
        <BranchStatCard label="Active Branches" value={stats.active} icon="check" tone="ic-green" />
        <BranchStatCard label="Total Employees" value={stats.employees} icon="users" tone="ic-blue" />
        <BranchStatCard label="Countries" value={stats.countries} icon="building" tone="ic-teal" />
      </div>

      <section className="card flush">
        <div className="toolbar">
          <div className="in-ico" style={{ flex: 1, minWidth: 240 }}>
            <HvIcon name="search" />
            <input
              type="text"
              className="input"
              style={{ width: "100%" }}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search branches by name, code, city, or head"
              aria-label="Search branches"
            />
          </div>
        </div>
        <div className="tw">
          <table>
            <thead>
              <tr>
                <th>Branch Name</th>
                <th>Code</th>
                <th>Location</th>
                <th>Branch Head</th>
                <th>Contact</th>
                <th>Employees</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8}>
                    <div className="empty"><HvIcon name="clock" />Loading…</div>
                  </td>
                </tr>
              ) : branches.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <div className="empty"><HvIcon name="pin" />No branches yet. Add a branch to get started.</div>
                  </td>
                </tr>
              ) : (
                branches.map((branch) => (
                  <BranchRow
                    key={branch.id}
                    branch={branch}
                    busy={deletingId === branch.id}
                    onEdit={() => setEditPayload(toFormPayload(branch))}
                    onDelete={() => void deleteBranch(branch)}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {editPayload ? (
        <BranchFormModal
          mode="edit"
          open
          initial={editPayload}
          onClose={() => setEditPayload(null)}
          onSaved={() => void load()}
        />
      ) : null}
    </>
  );
}

function BranchStatCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: number;
  icon: string;
  tone?: string;
}) {
  return (
    <div className="card kpi lift">
      <div className="k-top">
        <span className={`k-ico ${tone ?? ""}`}><HvIcon name={icon} /></span>
        {label}
      </div>
      <div className="k-val"><CountUp value={value} /></div>
    </div>
  );
}

function BranchRow({
  branch,
  busy,
  onEdit,
  onDelete,
}: {
  branch: ApiBranch;
  busy: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <tr>
      <td>
        <div className="who">
          <span className="sq" style={{ width: 30, height: 30, borderRadius: 9 }}><HvIcon name="pin" /></span>
          <b>{branch.name}</b>
        </div>
      </td>
      <td><span className="tag">{branch.code}</span></td>
      <td>{branch.location}</td>
      <td>{branch.head}</td>
      <td>
        <div className="who">
          <div>
            <b style={{ fontWeight: 500, fontSize: 12.5 }}>{branch.email}</b>
            <small>{branch.phone}</small>
          </div>
        </div>
      </td>
      <td><b>{branch.employees}</b></td>
      <td>
        <span className={branch.status === "Active" ? "chip green dot" : "chip grey dot"}>{branch.status}</span>
      </td>
      <td>
        <div className="act">
          <button
            type="button"
            className="ibtn"
            disabled={busy}
            onClick={onEdit}
            aria-label={`Edit ${branch.name}`}
            title="Edit branch"
          >
            <HvIcon name="edit" />
          </button>
          <button
            type="button"
            className="ibtn"
            style={{ color: "var(--red)" }}
            disabled={busy}
            onClick={onDelete}
            aria-label={`Delete ${branch.name}`}
            title="Delete branch"
          >
            <HvIcon name="trash" />
          </button>
        </div>
      </td>
    </tr>
  );
}
