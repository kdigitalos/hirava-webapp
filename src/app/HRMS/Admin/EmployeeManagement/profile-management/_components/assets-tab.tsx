"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { toast } from "@/lib/toast";
import { HvIcon } from "@/features/hv/HvIcon";

import pm from "./profile.module.css";
import { HvModal, ProfileAvatar } from "./profile-summary";

import {
  ASSET_CONDITION_OPTIONS,
  emptyAssetDraft,
  type AddAssetDraft,
  type EmployeeAssetAssignment,
  type EmployeeAssetsResponse,
} from "../_lib/assets-types";
import { initialsOf } from "@/lib/initials";

function assetIcon(name: string, model: string | null) {
  const blob = `${name} ${model ?? ""}`.toLowerCase();
  if (/phone|iphone|mobile|android/.test(blob)) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="7" y="2" width="10" height="20" rx="2" />
        <line x1="11" y1="18" x2="13" y2="18" />
      </svg>
    );
  }
  if (/watch/.test(blob)) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="6" />
        <polyline points="12 10 12 12 13.5 13.5" />
        <path d="M16.51 17.35l-.35 3.83a2 2 0 0 1-2 1.82H9.83a2 2 0 0 1-2-1.82l-.35-3.83m.01-10.7l.35-3.83A2 2 0 0 1 9.83 1h4.35a2 2 0 0 1 2 1.82l.35 3.83" />
      </svg>
    );
  }
  if (/monitor|display|screen/.test(blob)) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="3" width="20" height="14" rx="2" />
        <line x1="8" y1="21" x2="16" y2="21" />
        <line x1="12" y1="17" x2="12" y2="21" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </svg>
  );
}

function AvatarPhoto({
  name,
  src,
}: {
  name: string;
  src: string | null;
}) {
  const initials = initialsOf(name);
  return <ProfileAvatar emp={{ name, avatarPhoto: src, initials: initials || "?" }} />;
}

function AddAssetModal({
  open,
  busy,
  onClose,
  onSubmit,
}: {
  open: boolean;
  busy: boolean;
  onClose: () => void;
  onSubmit: (draft: AddAssetDraft) => Promise<void>;
}) {
  const [draft, setDraft] = useState<AddAssetDraft>(() => emptyAssetDraft());

  useEffect(() => {
    if (open) setDraft(emptyAssetDraft());
  }, [open]);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.assetName.trim()) {
      toast.error("Asset Name is required");
      return;
    }
    await onSubmit(draft);
  };

  return (
    <HvModal icon="package" title="Add Asset" onClose={onClose} closeDisabled={busy} wide>
      <form onSubmit={submit} className={pm.mform}>
        <div className="db">
          <div className="form three">
            <div className="f">
              <label>Asset Name:</label>
              <input
                className="input"
                type="text"
                aria-label="Asset Name"
                value={draft.assetName}
                onChange={(e) => setDraft((d) => ({ ...d, assetName: e.target.value }))}
              />
            </div>

            <div className="f">
              <label>Asset Type:</label>
              <input
                className="input"
                type="text"
                aria-label="Asset Type"
                value={draft.assetType}
                onChange={(e) => setDraft((d) => ({ ...d, assetType: e.target.value }))}
                placeholder="e.g. 16-inch 2023"
              />
            </div>

            <div className="f">
              <label>Condition:</label>
              <select
                className="input"
                aria-label="Condition"
                value={draft.condition}
                onChange={(e) => setDraft((d) => ({ ...d, condition: e.target.value as typeof d.condition }))}
              >
                {ASSET_CONDITION_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="f">
              <label>Date Handed To Employee:</label>
              <input
                className="input"
                type="date"
                aria-label="Date Handed To Employee"
                value={draft.dateHandedToEmployee}
                onChange={(e) => setDraft((d) => ({ ...d, dateHandedToEmployee: e.target.value }))}
              />
            </div>

            <div className="f">
              <label>Original Price:</label>
              <input
                className="input"
                type="number"
                aria-label="Original Price"
                min="0"
                step="0.01"
                value={draft.originalPrice}
                onChange={(e) => setDraft((d) => ({ ...d, originalPrice: e.target.value }))}
              />
            </div>

            <div className="f">
              <label>Display Size:</label>
              <input
                className="input"
                type="text"
                aria-label="Display Size"
                value={draft.displaySize}
                onChange={(e) => setDraft((d) => ({ ...d, displaySize: e.target.value }))}
                placeholder='e.g. 16"'
              />
            </div>

            <div className="f full">
              <label>Additional Notes (or Comments)</label>
              <textarea
                rows={4}
                aria-label="Additional Notes (or Comments)"
                value={draft.notes}
                onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
              />
            </div>
          </div>
        </div>

        <div className="df">
          <button type="button" className="btn" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn primary" disabled={busy}>
            {busy ? "Saving…" : "Assign"}
          </button>
        </div>
      </form>
    </HvModal>
  );
}

export function AssetsTab({ employeeId }: { employeeId: string }) {
  const [data, setData] = useState<EmployeeAssetsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setErr(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/employees/${encodeURIComponent(employeeId)}/assets`);
      if (!res.ok) {
        const t = await res.text();
        throw new Error(t || `Failed (${res.status})`);
      }
      const j = (await res.json()) as EmployeeAssetsResponse;
      setData(j);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not load assets");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo<EmployeeAssetAssignment[]>(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    if (!q) return data.assignments;
    return data.assignments.filter((a) => {
      const blob = `${a.asset.name} ${a.asset.model ?? ""} ${a.asset.assetTag} ${a.notes ?? ""}`.toLowerCase();
      return blob.includes(q);
    });
  }, [data, search]);

  const create = async (draft: AddAssetDraft) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/employees/${encodeURIComponent(employeeId)}/assets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assetName: draft.assetName,
          assetType: draft.assetType,
          condition: draft.condition,
          dateHandedToEmployee: draft.dateHandedToEmployee,
          originalPrice: draft.originalPrice,
          displaySize: draft.displaySize,
          notes: draft.notes,
        }),
      });
      if (!res.ok) {
        const t = await res.text();
        throw new Error(t || `Failed (${res.status})`);
      }
      toast.success("Asset assigned");
      setModalOpen(false);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to assign asset");
    } finally {
      setBusy(false);
    }
  };

  const release = async (assignmentId: string) => {
    if (!confirm("Release this asset? It will be returned to the available inventory.")) return;
    setBusy(true);
    try {
      const res = await fetch(
        `/api/employees/${encodeURIComponent(employeeId)}/assets/${encodeURIComponent(assignmentId)}`,
        { method: "DELETE" },
      );
      if (!res.ok && res.status !== 204) {
        const t = await res.text();
        throw new Error(t || `Failed (${res.status})`);
      }
      toast.success("Asset released");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to release asset");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="card flush">
        <div className="toolbar">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginRight: 8 }}>Employee Asset Management</h3>
          <div className="in-ico">
            <HvIcon name="search" />
            <input
              className="input"
              type="text"
              placeholder="Search Asset…"
              aria-label="Search Asset"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: 220 }}
            />
          </div>
          <span className="tag">{data?.employee.location ?? "—"}</span>
          <span className="tag">{data?.employee.department ?? "All Departments"}</span>
          <div style={{ marginLeft: "auto", display: "flex", gap: 10 }}>
            <button type="button" className="btn primary" onClick={() => setModalOpen(true)}>
              <HvIcon name="plus" />
              Add Asset
            </button>
          </div>
        </div>

        {err ? (
          <div className="info red" role="alert" style={{ margin: "0 20px 16px" }}>
            <HvIcon name="alert" />
            {err}
          </div>
        ) : null}

        <div className={pm.assetBody}>
          {loading && !data ? (
            <div className="empty" role="status"><HvIcon name="clock" />Loading…</div>
          ) : data ? (
            <>
              <div className="who" style={{ gap: 14 }}>
                <AvatarPhoto name={data.employee.name} src={data.employee.avatarPhoto} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <b style={{ fontSize: 15 }}>{data.employee.name}</b>
                  <small>{data.employee.jobTitle}</small>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
                    <span className={`chip dot ${data.employee.status === "ACTIVE" ? "green" : "grey"}`}>
                      {data.employee.status === "ACTIVE" ? "Active" : data.employee.status}
                    </span>
                    <span className="chip grey">
                      <HvIcon name="pin" />
                      {data.employee.location}
                    </span>
                  </div>
                </div>
              </div>

              {filtered.length === 0 ? (
                <div className="empty">
                  <HvIcon name="package" />
                  {search
                    ? "No assigned assets match your search."
                    : "No assets are currently assigned. Click Add Asset to allocate one."}
                </div>
              ) : (
                <div className={pm.assetGrid}>
                  {filtered.map((a) => (
                    <div key={a.id} className={pm.asset}>
                      <div className={pm.at}>
                        <span className="sq">{assetIcon(a.asset.name, a.asset.model)}</span>
                        <div style={{ minWidth: 0 }}>
                          <b>{a.asset.name}</b>
                          <small>
                            {a.asset.model || "—"} · {a.asset.assetTag}
                          </small>
                        </div>
                      </div>
                      <div className={pm.ar}>
                        <span className="chip green">Assigned</span>
                        <button
                          type="button"
                          onClick={() => release(a.id)}
                          disabled={busy}
                          title="Release asset"
                          className={`ibtn ${pm.delBtn} ${pm.ibtnRow}`}
                        >
                          <HvIcon name="trash" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : null}
        </div>
      </section>

      <AddAssetModal
        open={modalOpen}
        busy={busy}
        onClose={() => (busy ? null : setModalOpen(false))}
        onSubmit={create}
      />
    </>
  );
}
