"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { toast } from "@/lib/toast";

import { HvIcon } from "@/features/hv/HvIcon";

import pm from "./profile.module.css";
import { EditButton } from "./profile-summary";

import type { JobDetailsResponse } from "../_lib/job-details-types";

const EMPLOYMENT_TYPES = ["Full-time", "Part-time", "Contract", "Intern"] as const;

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "ACTIVE", label: "Active" },
  { value: "PROBATION", label: "Probation" },
  { value: "ON_LEAVE", label: "On leave" },
  { value: "TERMINATED", label: "Inactive" },
];

function GridField({
  label,
  editing,
  value,
  onChange,
  children,
}: {
  label: string;
  editing: boolean;
  value: string;
  onChange: (v: string) => void;
  children?: ReactNode;
}) {
  return (
    <div className="f">
      <label>{label}</label>
      {editing && children ? (
        children
      ) : editing ? (
        <input className="input" type="text" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <div className={pm.ro}>{value}</div>
      )}
    </div>
  );
}

function SaveCancel({ onCancel, onSave }: { onCancel: () => void; onSave: () => void }) {
  return (
    <>
      <button type="button" className="btn sm" onClick={onCancel}>
        Cancel
      </button>
      <button type="button" className="btn primary sm" onClick={onSave}>
        Save
      </button>
    </>
  );
}

export function JobDetailsTab({ employeeId }: { employeeId: string }) {
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [data, setData] = useState<JobDetailsResponse | null>(null);

  const [posEdit, setPosEdit] = useState(false);
  const [jobTitleId, setJobTitleId] = useState<string>("");
  const [departmentId, setDepartmentId] = useState<string>("");
  const [reportsToId, setReportsToId] = useState<string>("");
  const [employmentType, setEmploymentType] = useState<string>("");
  const [posCommitted, setPosCommitted] = useState<{
    jobTitleId: string;
    departmentId: string;
    reportsToId: string;
    employmentType: string;
  } | null>(null);

  const [workEdit, setWorkEdit] = useState(false);
  const [hireDate, setHireDate] = useState<string>("");
  const [workLocation, setWorkLocation] = useState("");
  const [status, setStatus] = useState<string>("ACTIVE");
  const [workCommitted, setWorkCommitted] = useState<{
    hireDate: string;
    workLocation: string;
    status: string;
  } | null>(null);

  const load = useCallback(async () => {
    setErr(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/employees/${encodeURIComponent(employeeId)}/job-details`);
      if (!res.ok) {
        if (res.status === 404) {
          setErr("Employee not found.");
          setData(null);
          return;
        }
        const t = await res.text();
        throw new Error(t || `Failed (${res.status})`);
      }
      const j = (await res.json()) as JobDetailsResponse;
      setData(j);
      const pj = j.position.jobTitleId ?? "";
      const pd = j.position.departmentId ?? "";
      const pr = j.position.reportsToEmployeeId ?? "";
      const pe = j.position.employmentType || "";
      setJobTitleId(pj);
      setDepartmentId(pd);
      setReportsToId(pr);
      setEmploymentType(pe);
      setPosCommitted({ jobTitleId: pj, departmentId: pd, reportsToId: pr, employmentType: pe });

      const wh = j.work.hireDate ?? "";
      const wl = j.work.workLocation === "—" ? "" : j.work.workLocation;
      const ws = j.work.status;
      setHireDate(wh);
      setWorkLocation(wl);
      setStatus(ws);
      setWorkCommitted({ hireDate: wh, workLocation: wl, status: ws });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not load job details");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  useEffect(() => {
    void load();
  }, [load]);

  const syncFromPayload = (j: JobDetailsResponse) => {
    setData(j);
    const pj = j.position.jobTitleId ?? "";
    const pd = j.position.departmentId ?? "";
    const pr = j.position.reportsToEmployeeId ?? "";
    const pe = j.position.employmentType || "";
    setJobTitleId(pj);
    setDepartmentId(pd);
    setReportsToId(pr);
    setEmploymentType(pe);
    setPosCommitted({ jobTitleId: pj, departmentId: pd, reportsToId: pr, employmentType: pe });

    const wh = j.work.hireDate ?? "";
    const wl = j.work.workLocation === "—" ? "" : j.work.workLocation;
    const ws = j.work.status;
    setHireDate(wh);
    setWorkLocation(wl);
    setStatus(ws);
    setWorkCommitted({ hireDate: wh, workLocation: wl, status: ws });
  };

  const patchJobDetails = async (body: Record<string, unknown>) => {
    const res = await fetch(`/api/employees/${encodeURIComponent(employeeId)}/job-details`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      let msg = await res.text();
      try {
        const o = JSON.parse(msg) as { error?: string };
        if (o.error) msg = o.error;
      } catch {
        /* keep text */
      }
      throw new Error(msg || `Request failed (${res.status})`);
    }
    const j = (await res.json()) as JobDetailsResponse;
    syncFromPayload(j);
  };

  const cancelPosition = () => {
    if (posCommitted) {
      setJobTitleId(posCommitted.jobTitleId);
      setDepartmentId(posCommitted.departmentId);
      setReportsToId(posCommitted.reportsToId);
      setEmploymentType(posCommitted.employmentType);
    }
    setPosEdit(false);
  };

  const savePosition = async () => {
    try {
      await patchJobDetails({
        jobTitleId: jobTitleId || null,
        departmentId: departmentId || null,
        reportsToEmployeeId: reportsToId || null,
        employmentType: employmentType.trim() || null,
      });
      setPosEdit(false);
      toast.success("Position details saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    }
  };

  const cancelWork = () => {
    if (workCommitted) {
      setHireDate(workCommitted.hireDate);
      setWorkLocation(workCommitted.workLocation);
      setStatus(workCommitted.status);
    }
    setWorkEdit(false);
  };

  const saveWork = async () => {
    try {
      await patchJobDetails({
        hireDate: hireDate.trim() ? hireDate.trim() : null,
        workLocation: workLocation.trim() || null,
        status,
      });
      setWorkEdit(false);
      toast.success("Work information saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    }
  };

  if (loading && !data) {
    return <div className="empty" role="status"><HvIcon name="clock" />Loading job details…</div>;
  }
  if (err || !data) {
    return (
      <div className="info" role="alert">
        <HvIcon name="alert" />
        {err ?? "Could not load job details."}
      </div>
    );
  }

  const opts = data.options;
  const statusChip =
    data.work.status === "ACTIVE" ? "chip dot green" : data.work.status === "PROBATION" ? "chip dot amber" : data.work.status === "ON_LEAVE" || data.work.status === "TERMINATED" ? "chip dot grey" : "chip dot";

  return (
    <div className="grid g12">
      <section className="card s6">
        <div className="ch">
          <h3>Position Details</h3>
          <div className="r">
            {posEdit ? (
              <SaveCancel onCancel={cancelPosition} onSave={() => void savePosition()} />
            ) : (
              <EditButton onEdit={() => setPosEdit(true)} />
            )}
          </div>
        </div>
        <div className="form">
          <GridField label="Job Title" editing={posEdit} value={data.position.jobTitle} onChange={() => {}}>
            <select className="input" aria-label="Job Title" value={jobTitleId} onChange={(e) => setJobTitleId(e.target.value)}>
              <option value="">—</option>
              {opts.jobTitles.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </GridField>
          <GridField label="Department" editing={posEdit} value={data.position.department} onChange={() => {}}>
            <select className="input" aria-label="Department" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
              <option value="">—</option>
              {opts.departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </GridField>
          <GridField label="Reports To" editing={posEdit} value={data.position.reportsToName} onChange={() => {}}>
            <select className="input" aria-label="Reports To" value={reportsToId} onChange={(e) => setReportsToId(e.target.value)}>
              <option value="">—</option>
              {opts.reportsToCandidates.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </GridField>
          <GridField
            label="Employment Type"
            editing={posEdit}
            value={data.position.employmentType || "Not provided"}
            onChange={(v) => setEmploymentType(v)}
          >
            <select className="input" aria-label="Employment Type" value={employmentType} onChange={(e) => setEmploymentType(e.target.value)}>
              <option value="">Not provided</option>
              {EMPLOYMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </GridField>
        </div>
      </section>

      <section className="card s6">
        <div className="ch">
          <h3>Work Information</h3>
          <div className="r">
            {workEdit ? (
              <SaveCancel onCancel={cancelWork} onSave={() => void saveWork()} />
            ) : (
              <EditButton onEdit={() => setWorkEdit(true)} />
            )}
          </div>
        </div>
        <div className="form">
          <div className="f">
            <label>Start Date</label>
            {workEdit ? (
              <input className="input" type="date" aria-label="Start Date" value={hireDate} onChange={(e) => setHireDate(e.target.value)} />
            ) : (
              <div className={pm.ro}>{data.work.hireDateDisplay}</div>
            )}
          </div>
          <GridField label="Work Location" editing={workEdit} value={workEdit ? workLocation : data.work.workLocation} onChange={(v) => setWorkLocation(v)} />
          <div className="f full">
            <label>Current Status</label>
            {workEdit ? (
              <select className="input" aria-label="Current Status" value={status} onChange={(e) => setStatus(e.target.value)}>
                {STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            ) : (
              <div className={pm.ro}><span className={statusChip}>{data.work.statusLabel}</span></div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
