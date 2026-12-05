"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { toast } from "sonner";

import { HvIcon } from "@/features/hv/HvIcon";

import type { EmployeeStatus } from "@/generated/prisma/enums";

type AvailableAsset = {
  id: string;
  assetTag: string;
  name: string;
  model: string | null;
  category: string | null;
};

type EmployeeOption = {
  id: string;
  firstName: string;
  lastName: string;
  status: EmployeeStatus;
  department: { name: string } | null;
};

function todayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

async function parseJsonError(res: Response): Promise<string> {
  const text = await res.text();
  try {
    const j = JSON.parse(text) as { error?: string };
    if (j.error) return j.error;
  } catch {
    /* ignore */
  }
  return text.slice(0, 200) || `Request failed (${res.status})`;
}

type Props = {
  open: boolean;
  onClose: () => void;
  onAllocated: () => void;
};

export function AllocateAssetModal({ open, onClose, onAllocated }: Props) {
  const titleId = useId();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [assets, setAssets] = useState<AvailableAsset[]>([]);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [loadErr, setLoadErr] = useState<string | null>(null);

  const [assetId, setAssetId] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [assignedAt, setAssignedAt] = useState(todayIsoDate);
  const [notes, setNotes] = useState("");

  const loadOptions = useCallback(async () => {
    setLoading(true);
    setLoadErr(null);
    try {
      const [aRes, eRes] = await Promise.all([
        fetch("/api/assets/available", { cache: "no-store", credentials: "include" }),
        fetch("/api/employees", { cache: "no-store", credentials: "include" }),
      ]);
      if (!aRes.ok) throw new Error(await parseJsonError(aRes));
      if (!eRes.ok) throw new Error(await parseJsonError(eRes));
      setAssets((await aRes.json()) as AvailableAsset[]);
      const allEmps = (await eRes.json()) as EmployeeOption[];
      setEmployees(
        allEmps.filter((e) => e.status !== "TERMINATED").sort((a, b) => {
          const an = `${a.lastName} ${a.firstName}`;
          const bn = `${b.lastName} ${b.firstName}`;
          return an.localeCompare(bn);
        }),
      );
    } catch (e) {
      setLoadErr(e instanceof Error ? e.message : "Failed to load");
      setAssets([]);
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      setAssetId("");
      setEmployeeId("");
      setAssignedAt(todayIsoDate());
      setNotes("");
      void loadOptions();
    }
  }, [open, loadOptions]);

  if (!open) {
    return null;
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetId || !employeeId || !assignedAt) {
      toast.error("Select an asset, employee, and allocation date");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/asset-assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          assetId,
          employeeId,
          assignedAt,
          notes: notes.trim() || null,
        }),
      });
      if (!res.ok) {
        throw new Error(await parseJsonError(res));
      }
      toast.success("Asset allocated");
      onAllocated();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSubmitting(false);
    }
  };

  const saveDisabled = submitting || loading || !assets.length;

  return (
    <>
      <div className="scrim open" role="presentation" onClick={onClose} />
      <form className="modal open" role="dialog" aria-modal="true" aria-labelledby={titleId} onSubmit={submit}>
        <div className="dh">
          <span className="sq"><HvIcon name="package" /></span>
          <div>
            <h3 id={titleId}>Allocate Asset to Employee</h3>
            <p>Assign an available asset to an employee</p>
          </div>
          <button type="button" className="ibtn x" onClick={onClose} aria-label="Close"><HvIcon name="x" /></button>
        </div>
        <div className="db">
          {loadErr ? <div className="info amber" style={{ marginBottom: 14 }}><HvIcon name="alert" />{loadErr}</div> : null}
          {loading ? <div className="empty" style={{ marginBottom: 14 }}><HvIcon name="clock" />Loading options…</div> : null}
          <div className="form">
            <div className="f full">
              <label htmlFor={`${titleId}-asset`}>Select Assets <i>*</i></label>
              <select
                id={`${titleId}-asset`}
                className="input"
                required
                value={assetId}
                onChange={(e) => setAssetId(e.target.value)}
                disabled={loading}
              >
                <option value="">Select asset</option>
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.assetTag} — {a.name}
                    {a.model && a.model !== a.name ? ` (${a.model})` : ""}
                    {a.category ? ` · ${a.category}` : ""}
                  </option>
                ))}
              </select>
              {!loading && assets.length === 0 ? (
                <span className="hint">No available assets. Add assets in Asset Management or return an allocated asset first.</span>
              ) : null}
            </div>
            <div className="f">
              <label htmlFor={`${titleId}-emp`}>Select Employee <i>*</i></label>
              <select
                id={`${titleId}-emp`}
                className="input"
                required
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                disabled={loading}
              >
                <option value="">Select employee</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.firstName} {e.lastName}
                    {e.department?.name ? ` · ${e.department.name}` : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="f">
              <label htmlFor={`${titleId}-date`}>Allocation date <i>*</i></label>
              <input
                id={`${titleId}-date`}
                type="date"
                className="input"
                required
                value={assignedAt}
                onChange={(e) => setAssignedAt(e.target.value)}
                disabled={loading}
              />
            </div>
            <div className="f full">
              <label htmlFor={`${titleId}-note`}>Note</label>
              <textarea
                id={`${titleId}-note`}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional context for this allocation…"
                rows={3}
                disabled={loading}
              />
            </div>
          </div>
        </div>
        <div className="df">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button
            type="submit"
            className="btn primary"
            disabled={saveDisabled}
            style={saveDisabled ? { pointerEvents: "none", opacity: 0.6 } : undefined}
          >
            {submitting ? "Saving…" : "Save asset"}
          </button>
        </div>
      </form>
    </>
  );
}
