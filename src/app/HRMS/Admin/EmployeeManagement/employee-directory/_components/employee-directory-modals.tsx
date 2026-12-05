"use client";

import type { FormEvent } from "react";
import { Fragment, useCallback, useEffect, useId, useState } from "react";
import { toast } from "@/lib/toast";

import { HvIcon } from "@/features/hv/HvIcon";

import { DialogHead, Field, HvDialog } from "./hv-ui";
import type { EmployeeDetailsStored } from "../_lib/map-employee-directory-row";
import { initialsOf } from "@/lib/initials";

type Option = { id: string; name: string };

type EmployeeApi = {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  status: string;
  hireDate: string | null;
  departmentId: string | null;
  jobTitleId: string | null;
  employeeDetails: unknown;
  department: { name: string } | null;
  jobTitle: { id: string; name: string } | null;
};

function parseDetails(raw: unknown): EmployeeDetailsStored {
  if (!raw || typeof raw !== "object") return {};
  return raw as EmployeeDetailsStored;
}

function toInputDate(hire: string | null | undefined): string {
  if (!hire) return "";
  const s = typeof hire === "string" ? hire : new Date(hire).toISOString();
  return s.slice(0, 10);
}

const STATUS_OPTIONS = [
  { label: "Active", value: "ACTIVE" },
  { label: "Probation", value: "PROBATION" },
  { label: "On leave", value: "ON_LEAVE" },
  { label: "Inactive", value: "TERMINATED" },
] as const;

export function EmployeeViewModal({
  open,
  employeeId,
  onClose,
}: {
  open: boolean;
  employeeId: string | null;
  onClose: () => void;
}) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [row, setRow] = useState<EmployeeApi | null>(null);

  const load = useCallback(async () => {
    if (!employeeId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/employees/${employeeId}`, {
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(j?.error ?? `Load failed (${res.status})`);
      }
      setRow((await res.json()) as EmployeeApi);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load employee");
      setRow(null);
    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open || !employeeId) return;
    void load();
  }, [open, employeeId, load]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!mounted || !open || !employeeId) return null;

  const d = row ? parseDetails(row.employeeDetails) : {};
  const statusLabel = STATUS_OPTIONS.find((o) => o.value === row?.status)?.label ?? row?.status ?? "—";

  const kv: [string, string][] = row
    ? [
        ["Name", `${row.firstName} ${row.lastName}`],
        ["Employee ID", row.employeeCode],
        ["Department", row.department?.name ?? "—"],
        ["Role", row.jobTitle?.name ?? "—"],
        ["Status", statusLabel],
        ["Location", d.location?.trim() || "—"],
        ["Manager", d.manager?.trim() || "—"],
        ["Email", row.email ?? "—"],
        ["Phone", row.phone ?? "—"],
        ["Hire date", toInputDate(row.hireDate) || "—"],
      ]
    : [];

  return (
    <HvDialog labelledBy={titleId} onClose={onClose}>
      <DialogHead
        lead={row ? <span className="avatar">{initialsOf(row.firstName, row.lastName)}</span> : <span className="sq" aria-hidden><HvIcon name="users" /></span>}
        title="Employee details"
        titleId={titleId}
        sub={row ? `${row.firstName} ${row.lastName} · ${row.employeeCode}` : undefined}
        onClose={onClose}
      />
      <div className="db">
        {error ? (
          <div className="info red" role="alert"><HvIcon name="alert" />{error}</div>
        ) : loading || !row ? (
          <div className="empty" role="status"><HvIcon name="clock" />Loading…</div>
        ) : (
          <dl className="kv">
            {kv.map(([k, v]) => (
              <Fragment key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </Fragment>
            ))}
          </dl>
        )}
      </div>
      <div className="df">
        <button type="button" className="btn" onClick={onClose}>
          Close
        </button>
      </div>
    </HvDialog>
  );
}

type EditForm = {
  firstName: string;
  lastName: string;
  employeeCode: string;
  email: string;
  phone: string;
  departmentId: string;
  jobTitleId: string;
  hireDate: string;
  location: string;
  manager: string;
  status: string;
};

function emptyEditForm(): EditForm {
  return {
    firstName: "",
    lastName: "",
    employeeCode: "",
    email: "",
    phone: "",
    departmentId: "",
    jobTitleId: "",
    hireDate: "",
    location: "",
    manager: "",
    status: "ACTIVE",
  };
}

export function EmployeeEditModal({
  open,
  employeeId,
  onClose,
  onSaved,
  onDeleted,
}: {
  open: boolean;
  employeeId: string | null;
  onClose: () => void;
  onSaved?: () => void | Promise<void>;
  onDeleted?: () => void | Promise<void>;
}) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<EditForm>(emptyEditForm);
  const [departments, setDepartments] = useState<Option[]>([]);
  const [jobTitles, setJobTitles] = useState<Option[]>([]);

  const loadAll = useCallback(async () => {
    if (!employeeId) return;
    setLoading(true);
    setError(null);
    try {
      const [empRes, dRes, jRes] = await Promise.all([
        fetch(`/api/employees/${employeeId}`, { credentials: "include", cache: "no-store" }),
        fetch("/api/departments", { credentials: "include", cache: "no-store" }),
        fetch("/api/job-titles", { credentials: "include", cache: "no-store" }),
      ]);
      if (!empRes.ok) {
        const j = (await empRes.json().catch(() => null)) as { error?: string } | null;
        throw new Error(j?.error ?? `Load failed (${empRes.status})`);
      }
      const emp = (await empRes.json()) as EmployeeApi;
      const dJson = dRes.ok ? ((await dRes.json()) as Option[]) : [];
      const jJson = jRes.ok ? ((await jRes.json()) as Option[]) : [];
      setDepartments(Array.isArray(dJson) ? dJson : []);
      setJobTitles(Array.isArray(jJson) ? jJson : []);
      const det = parseDetails(emp.employeeDetails);
      setForm({
        firstName: emp.firstName ?? "",
        lastName: emp.lastName ?? "",
        employeeCode: emp.employeeCode ?? "",
        email: emp.email ?? "",
        phone: emp.phone ?? "",
        departmentId: emp.departmentId ?? "",
        jobTitleId: emp.jobTitleId ?? "",
        hireDate: toInputDate(emp.hireDate),
        location: det.location?.trim() ?? "",
        manager: det.manager?.trim() ?? "",
        status: emp.status || "ACTIVE",
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load employee");
      setForm(emptyEditForm());
    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open || !employeeId) return;
    void loadAll();
  }, [open, employeeId, loadAll]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!employeeId) return;
    setError(null);
    setSaving(true);
    try {
      const empRes = await fetch(`/api/employees/${employeeId}`, { credentials: "include", cache: "no-store" });
      if (!empRes.ok) throw new Error("Could not read employee for update");
      const current = (await empRes.json()) as EmployeeApi;
      const prevDetails =
        current.employeeDetails && typeof current.employeeDetails === "object"
          ? { ...(current.employeeDetails as Record<string, unknown>) }
          : {};
      const mergedDetails = {
        ...prevDetails,
        location: form.location.trim() || null,
        manager: form.manager.trim() || null,
      };

      const res = await fetch(`/api/employees/${employeeId}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          employeeCode: form.employeeCode.trim(),
          email: form.email.trim() || null,
          phone: form.phone.trim() || null,
          departmentId: form.departmentId.trim() || null,
          jobTitleId: form.jobTitleId.trim() || null,
          hireDate: form.hireDate.trim() || null,
          status: form.status,
          employeeDetails: mergedDetails,
        }),
      });
      if (!res.ok) {
        let msg = `Save failed (${res.status})`;
        try {
          const j = (await res.json()) as { error?: string };
          if (j.error) msg = j.error;
        } catch {
          /* ignore */
        }
        throw new Error(msg);
      }
      toast.success("Employee updated successfully");
      await Promise.resolve(onSaved?.());
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!employeeId) return;
    const ok = window.confirm(
      "Delete this employee permanently? Related records may be removed. This cannot be undone.",
    );
    if (!ok) return;
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/employees/${employeeId}`, {
        method: "DELETE",
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok && res.status !== 204) {
        let msg = `Delete failed (${res.status})`;
        try {
          const j = (await res.json()) as { error?: string };
          if (j.error) msg = j.error;
        } catch {
          /* ignore */
        }
        throw new Error(msg);
      }
      toast.success("Employee deleted successfully");
      await Promise.resolve(onDeleted?.());
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setDeleting(false);
    }
  }

  if (!mounted || !open || !employeeId) return null;

  const set = (key: keyof EditForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <HvDialog kind="drawer" labelledBy={titleId} onClose={onClose}>
      <DialogHead
        icon="edit"
        title="Edit employee"
        titleId={titleId}
        sub={form.firstName || form.employeeCode ? `${form.firstName} ${form.lastName}${form.employeeCode ? ` · ${form.employeeCode}` : ""}` : undefined}
        onClose={onClose}
      />

      <form onSubmit={(e) => void handleSubmit(e)} style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
        <div className="db">
          {error ? (
            <div className="info red" role="alert" style={{ marginBottom: 14 }}>
              <HvIcon name="alert" />
              {error}
            </div>
          ) : null}
          {loading ? (
            <div className="empty" role="status"><HvIcon name="clock" />Loading…</div>
          ) : (
            <div className="form">
              <Field label="First name">
                <input required className="input" value={form.firstName} onChange={set("firstName")} />
              </Field>
              <Field label="Last name">
                <input required className="input" value={form.lastName} onChange={set("lastName")} />
              </Field>
              <Field label="Employee ID">
                <input required className="input" value={form.employeeCode} onChange={set("employeeCode")} />
              </Field>
              <Field label="Email">
                <input type="email" className="input" value={form.email} onChange={set("email")} />
              </Field>
              <Field label="Phone">
                <input className="input" value={form.phone} onChange={set("phone")} inputMode="tel" />
              </Field>
              <Field label="Department">
                <select className="input" value={form.departmentId} onChange={set("departmentId")}>
                  <option value="">— None —</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Role (job title)">
                <select className="input" value={form.jobTitleId} onChange={set("jobTitleId")}>
                  <option value="">— None —</option>
                  {jobTitles.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Hire date">
                <input type="date" className="input" value={form.hireDate} onChange={set("hireDate")} />
              </Field>
              <Field label="Status">
                <select className="input" value={form.status} onChange={set("status")}>
                  {STATUS_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Location">
                <input className="input" value={form.location} onChange={set("location")} placeholder="e.g. Hyderabad" />
              </Field>
              <Field label="Manager" full>
                <input className="input" value={form.manager} onChange={set("manager")} placeholder="Manager name" />
              </Field>
            </div>
          )}
        </div>
        <div className="df">
          <button
            type="button"
            className="btn no"
            style={{ marginRight: "auto" }}
            disabled={loading || deleting || saving}
            onClick={() => void handleDelete()}
          >
            <HvIcon name="trash" />
            {deleting ? "Deleting…" : "Delete"}
          </button>
          <button type="button" className="btn" disabled={saving || deleting} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn primary" disabled={loading || saving || deleting}>
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </HvDialog>
  );
}
