"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { toast } from "sonner";

import { HvIcon } from "@/features/hv/HvIcon";

import type { EmployeeStatus } from "@/generated/prisma/enums";

type AssetOption = { id: string; assetTag: string; name: string };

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
  onCreated: () => void;
};

export function ReportIncidentModal({ open, onClose, onCreated }: Props) {
  const titleId = useId();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [assets, setAssets] = useState<AssetOption[]>([]);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [loadErr, setLoadErr] = useState<string | null>(null);

  const [assetId, setAssetId] = useState("");
  const [reporterEmployeeId, setReporterEmployeeId] = useState("");
  const [incidentType, setIncidentType] = useState<"LOST" | "DAMAGED" | "">("");
  const [incidentDate, setIncidentDate] = useState(todayIsoDate);
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [estimatedCost, setEstimatedCost] = useState("");
  const [priority, setPriority] = useState<"LOW" | "MEDIUM" | "HIGH">("MEDIUM");
  const [files, setFiles] = useState<FileList | null>(null);

  const loadOptions = useCallback(async () => {
    setLoading(true);
    setLoadErr(null);
    try {
      const [aRes, eRes] = await Promise.all([
        fetch("/api/assets", { cache: "no-store", credentials: "include" }),
        fetch("/api/employees", { cache: "no-store", credentials: "include" }),
      ]);
      if (!aRes.ok) throw new Error(await parseJsonError(aRes));
      if (!eRes.ok) throw new Error(await parseJsonError(eRes));
      setAssets((await aRes.json()) as AssetOption[]);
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
      setReporterEmployeeId("");
      setIncidentType("");
      setIncidentDate(todayIsoDate());
      setLocation("");
      setDescription("");
      setEstimatedCost("");
      setPriority("MEDIUM");
      setFiles(null);
      void loadOptions();
    }
  }, [open, loadOptions]);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetId || !reporterEmployeeId || !incidentType || !incidentDate || !location || !description) {
      toast.error("Fill all required fields");
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.set("assetId", assetId);
      fd.set("reporterEmployeeId", reporterEmployeeId);
      fd.set("incidentType", incidentType);
      fd.set("incidentDate", incidentDate);
      fd.set("location", location);
      fd.set("description", description);
      fd.set("priority", priority);
      if (estimatedCost.trim()) fd.set("estimatedCost", estimatedCost.trim());
      if (files) {
        for (let i = 0; i < files.length; i += 1) {
          fd.append("attachments", files[i]!);
        }
      }
      const res = await fetch("/api/lost-damage-incidents", {
        method: "POST",
        body: fd,
        credentials: "include",
      });
      if (!res.ok) throw new Error(await parseJsonError(res));
      toast.success("Incident reported");
      onCreated();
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
      <form
        className="modal open"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        style={{ width: "min(780px, calc(100vw - 24px))", maxHeight: "90vh" }}
        onSubmit={submit}
      >
        <div className="dh">
          <span className="sq ic-red"><HvIcon name="alert" /></span>
          <div>
            <h3 id={titleId}>Report Lost or Damaged Asset</h3>
            <p>Submit an incident for HR review</p>
          </div>
          <button type="button" className="ibtn x" onClick={onClose} aria-label="Close"><HvIcon name="x" /></button>
        </div>

        <div className="db">
          {loadErr ? <div className="info amber" style={{ marginBottom: 14 }}><HvIcon name="alert" />{loadErr}</div> : null}
          {loading ? <div className="empty" style={{ marginBottom: 14 }}><HvIcon name="clock" />Loading…</div> : null}

          <div className="form three">
            <div className="f">
              <label htmlFor={`${titleId}-asset`}>Asset <i>*</i></label>
              <select id={`${titleId}-asset`} className="input" required value={assetId} onChange={(e) => setAssetId(e.target.value)} disabled={loading}>
                <option value="">Select Asset</option>
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.assetTag} — {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="f">
              <label htmlFor={`${titleId}-emp`}>Reporting employee <i>*</i></label>
              <select id={`${titleId}-emp`} className="input" required value={reporterEmployeeId} onChange={(e) => setReporterEmployeeId(e.target.value)} disabled={loading}>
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
              <label htmlFor={`${titleId}-type`}>Incident type <i>*</i></label>
              <select
                id={`${titleId}-type`}
                className="input"
                required
                value={incidentType}
                onChange={(e) => setIncidentType(e.target.value as typeof incidentType)}
                disabled={loading}
              >
                <option value="">Select type</option>
                <option value="LOST">Lost</option>
                <option value="DAMAGED">Damaged</option>
              </select>
            </div>

            <div className="f">
              <label htmlFor={`${titleId}-date`}>Date of incident <i>*</i></label>
              <input id={`${titleId}-date`} type="date" className="input" required value={incidentDate} onChange={(e) => setIncidentDate(e.target.value)} disabled={loading} />
            </div>

            <div className="f">
              <label htmlFor={`${titleId}-loc`}>Location <i>*</i></label>
              <input
                id={`${titleId}-loc`}
                type="text"
                className="input"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Where did it happen?"
                disabled={loading}
              />
            </div>

            <div className="f full" style={{ order: 99 }}>
              <label htmlFor={`${titleId}-desc`}>Description <i>*</i></label>
              <textarea
                id={`${titleId}-desc`}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Provide detailed information about what happened"
                rows={3}
                disabled={loading}
              />
            </div>

            <div className="f">
              <label htmlFor={`${titleId}-cost`}>Estimated cost (INR)</label>
              <input
                id={`${titleId}-cost`}
                type="text"
                inputMode="decimal"
                className="input"
                value={estimatedCost}
                onChange={(e) => setEstimatedCost(e.target.value)}
                placeholder="Optional"
                disabled={loading}
              />
            </div>

            <div className="f">
              <label htmlFor={`${titleId}-prio`}>Priority</label>
              <select id={`${titleId}-prio`} className="input" value={priority} onChange={(e) => setPriority(e.target.value as typeof priority)} disabled={loading}>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </div>

            <div className="f" style={{ gridColumn: "span 2" }}>
              <label htmlFor={`${titleId}-files`}>Attachments (photos, police report)</label>
              <label className="file" htmlFor={`${titleId}-files`}>
                <span className="fi"><HvIcon name="upload" /></span>
                <div style={{ minWidth: 0 }}>
                  <b>{files && files.length > 0 ? `${files.length} file(s) selected` : "Choose files"}</b>
                  {files && files.length > 0 ? (
                    <small style={{ display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {Array.from(files).map((f) => f.name).join(", ")}
                    </small>
                  ) : null}
                </div>
              </label>
              <input
                id={`${titleId}-files`}
                type="file"
                multiple
                hidden
                accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => setFiles(e.target.files)}
                disabled={loading}
              />
            </div>
          </div>
        </div>

        <div className="df">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn primary" disabled={saveDisabled} style={saveDisabled ? { pointerEvents: "none", opacity: 0.6 } : undefined}>
            {submitting ? "Submitting…" : "Submit Report"}
          </button>
        </div>
      </form>
    </>
  );
}
