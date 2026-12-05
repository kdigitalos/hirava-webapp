"use client";

// Employee profile detail. Prototype language (new screens/employees.html): back link + pill tabs in one row,
// one full-width profile card (hero + sectioned four-column form) instead of short side columns.
import Link from "next/link";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "@/lib/toast";

import { HvIcon } from "@/features/hv/HvIcon";

import pm from "../_components/profile.module.css";
import { EditButton, ProfileHero, Sect } from "../_components/profile-summary";

import { buildBasicInfoPatch } from "../_lib/basic-info-patch";
import type { ProfileBasicInfoForm } from "../_lib/profile-cards-data";
import { apiRowToProfileCard, buildBasicInfoFormFromApi, type ApiEmployeeProfileRow } from "../_lib/profile-from-api";
import { JobDetailsTab } from "../_components/job-details-tab";
import { AttendanceTab } from "../_components/attendance-tab";
import { PayrollTab } from "../_components/payroll-tab";
import { DocumentsTab } from "../_components/documents-tab";
import { LifecycleTab } from "../_components/lifecycle-tab";
import { AssetsTab } from "../_components/assets-tab";

const basePath = "/HRMS/Admin/EmployeeManagement/profile-management";

const TABS = [
  "Basic info",
  "Job Details",
  "Payroll",
  "Attendance",
  "Documents",
  "Life cycle",
  "Asset",
] as const;

const GENDER_OPTIONS = ["Male", "Female", "Non-binary", "I'd Prefer not to say", "Other"] as const;

function FieldRow({
  label,
  editing,
  value,
  onChange,
  className,
  children,
}: {
  label: string;
  editing: boolean;
  value: string;
  onChange: (v: string) => void;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={`f ${className ?? ""}`.trim()}>
      <label>{label}</label>
      {editing && children ? (
        children
      ) : editing ? (
        <input className="input" aria-label={label} type="text" value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <div className={pm.ro}>{value || "Not provided"}</div>
      )}
    </div>
  );
}

function BasicInfoTab({
  employeeRow,
  initialOpenEdit = false,
  onSaved,
}: {
  employeeRow: ApiEmployeeProfileRow;
  initialOpenEdit?: boolean;
  onSaved: (row: ApiEmployeeProfileRow) => void;
}) {
  const header = apiRowToProfileCard(employeeRow);
  const [editing, setEditing] = useState(initialOpenEdit);
  const [committed, setCommitted] = useState<ProfileBasicInfoForm>(() => buildBasicInfoFormFromApi(employeeRow));
  const [form, setForm] = useState<ProfileBasicInfoForm>(() => buildBasicInfoFormFromApi(employeeRow));
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const lastEmployeeId = useRef(employeeRow.id);

  useEffect(() => {
    const next = buildBasicInfoFormFromApi(employeeRow);
    setCommitted(next);
    setForm(next);
    if (lastEmployeeId.current !== employeeRow.id) {
      lastEmployeeId.current = employeeRow.id;
      setEditing(false);
    }
  }, [employeeRow]);

  const patch = useCallback(<K extends keyof ProfileBasicInfoForm>(key: K, value: ProfileBasicInfoForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  const onSave = async () => {
    if (saving) return;
    setSaving(true); setSaveError("");
    try {
      const response = await fetch(`/api/employees/${encodeURIComponent(employeeRow.id)}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildBasicInfoPatch(employeeRow, form)),
      });
      if (!response.ok) throw new Error("Could not save profile changes. Please retry.");
      const refreshed = await fetch(`/api/employees/${encodeURIComponent(employeeRow.id)}`, { cache: "no-store" });
      if (!refreshed.ok) throw new Error("Changes saved, but reloading failed. Refresh this page.");
      const row = await refreshed.json() as ApiEmployeeProfileRow;
      onSaved(row); setEditing(false); toast.success("Profile changes saved.");
    } catch (e) { setSaveError((e as Error).message); }
    finally { setSaving(false); }
  };

  const onCancel = () => {
    setForm({ ...committed });
    setSaveError("");
    setEditing(false);
  };

  return (
    <section className="card">
      {saveError && <div role="alert" className="info red" style={{ marginBottom: 14 }}><HvIcon name="alert" />{saveError}</div>}
      <ProfileHero
        emp={header}
        basic={form}
        actions={
          editing ? (
            <>
              <button type="button" className="btn" onClick={onCancel} disabled={saving}>
                Cancel
              </button>
              <button type="button" className="btn primary" onClick={() => void onSave()} disabled={saving}>
                Save
              </button>
            </>
          ) : (
            <EditButton onEdit={() => setEditing(true)} small={false} />
          )
        }
      >
        {editing ? (
          <div className={pm.heroEdit}>
            <input
              className="input"
              type="text"
              value={form.cardName}
              onChange={(e) => patch("cardName", e.target.value)}
              style={{ fontSize: 16, fontWeight: 600 }}
              aria-label="Name on profile"
            />
            <input
              className="input"
              type="text"
              value={form.jobTitle}
              onChange={(e) => patch("jobTitle", e.target.value)}
              style={{ fontWeight: 600, color: "var(--purple)" }}
              aria-label="Job title (managed in Job Details)"
              readOnly
            />
            <div className="f">
              <label>Employee ID</label>
              <input
                className="input"
                type="text"
                value={form.employeeCode}
                readOnly
                onChange={(e) => patch("employeeCode", e.target.value)}
                aria-label="Employee ID"
              />
            </div>
            <div className="f">
              <label>Date of join</label>
              <input
                className="input"
                type="text"
                value={form.dateOfJoin}
                onChange={(e) => patch("dateOfJoin", e.target.value)}
                placeholder="DD/MM/YYYY"
                aria-label="Date of join"
              />
            </div>
          </div>
        ) : null}
      </ProfileHero>

      <div className={pm.form4} style={{ marginTop: 10 }}>
        <Sect title="Personal Details" />
        <FieldRow label="Full Name" editing={editing} value={form.fullName} onChange={(v) => patch("fullName", v)} />
        <FieldRow label="Display Name" editing={editing} value={form.displayName} onChange={(v) => patch("displayName", v)} />
        <FieldRow label="Gender" editing={editing} value={form.gender} onChange={(v) => patch("gender", v)}>
          <select className="input" aria-label="Gender" value={form.gender} onChange={(e) => patch("gender", e.target.value)}>
            <option value="">Not provided</option>
            {GENDER_OPTIONS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </FieldRow>
        <FieldRow label="Country/Region" editing={editing} value={form.country} onChange={(v) => patch("country", v)} />
        <FieldRow label="State" editing={editing} value={form.state} onChange={(v) => patch("state", v)} />
        <FieldRow label="Language" editing={editing} value={form.language} onChange={(v) => patch("language", v)} />
        <FieldRow label="Time Zone" editing={editing} value={form.timeZone} onChange={(v) => patch("timeZone", v)} className={pm.w2} />

        <Sect title="Contact Details" />
        <FieldRow label="Personal Email" editing={editing} value={form.personalEmail} onChange={(v) => patch("personalEmail", v)} />
        <FieldRow label="Phone Number" editing={editing} value={form.phoneMasked} onChange={(v) => patch("phoneMasked", v)} />
        <FieldRow label="Current Address" editing={editing} value={form.currentAddressMasked} onChange={(v) => patch("currentAddressMasked", v)} />
        <FieldRow label="Permanent Address" editing={editing} value={form.permanentAddressMasked} onChange={(v) => patch("permanentAddressMasked", v)} />

        <Sect title="Emergency Contact">
          {editing ? (
            <input
              className="input"
              type="text"
              value={form.emergencyRelation}
              onChange={(e) => patch("emergencyRelation", e.target.value)}
              style={{ maxWidth: 140, height: 32, fontSize: 12 }}
              aria-label="Relationship"
            />
          ) : (
            <span className="tag">{form.emergencyRelation}</span>
          )}
        </Sect>
        <FieldRow label="Contact Name" editing={editing} value={form.emergencyNameMasked} onChange={(v) => patch("emergencyNameMasked", v)} className={pm.w2} />
        <FieldRow label="Contact Phone" editing={editing} value={form.emergencyPhoneMasked} onChange={(v) => patch("emergencyPhoneMasked", v)} className={pm.w2} />
      </div>
    </section>
  );
}

function readEditIntentFromSearchParams(searchParams: ReturnType<typeof useSearchParams>): boolean {
  const raw = searchParams.get("edit");
  return raw === "1" || raw === "true" || raw === "yes";
}

export default function EmployeeProfileDetailPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const employeeId = typeof params.employeeId === "string" ? params.employeeId : "";
  const openBasicInfoInEdit = readEditIntentFromSearchParams(searchParams);

  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]>("Basic info");
  const [row, setRow] = useState<ApiEmployeeProfileRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!searchParams.get("edit")) return;
    router.replace(pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  useEffect(() => {
    if (!employeeId) return;
    let cancelled = false;
    setErr(null);
    setLoading(true);
    void (async () => {
      try {
        const res = await fetch(`/api/employees/${encodeURIComponent(employeeId)}`);
        if (!res.ok) {
          if (res.status === 404) {
            if (!cancelled) {
              setErr("Employee profile not found.");
              setRow(null);
            }
            return;
          }
          const t = await res.text();
          throw new Error(t || `Failed (${res.status})`);
        }
        const j = (await res.json()) as ApiEmployeeProfileRow;
        if (!cancelled) setRow(j);
      } catch (e) {
        if (!cancelled) {
          setErr(e instanceof Error ? e.message : "Could not load profile");
          setRow(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [employeeId]);

  if (!employeeId) {
    return (
      <div className="hv" data-page="employees">
        <div className="empty"><HvIcon name="alert" />Invalid link.</div>
        <div>
          <Link href={basePath} className="more">
            Back to Profile Management
          </Link>
        </div>
      </div>
    );
  }

  if (loading && !row) {
    return (
      <div className="hv" data-page="employees">
        <div>
          <Link href={basePath} className="more">
            ← Back to Profile Management
          </Link>
        </div>
        <div className="empty" role="status"><HvIcon name="clock" />Loading profile…</div>
      </div>
    );
  }

  if (err || !row) {
    return (
      <div className="hv" data-page="employees">
        <div>
          <Link href={basePath} className="more">
            ← Back to Profile Management
          </Link>
        </div>
        <div className="info" role="alert">
          <HvIcon name="alert" />
          {err ?? "Employee profile not found."}
        </div>
      </div>
    );
  }

  return (
    <div className="hv" data-page="employees">
      <div className={pm.bar}>
        <Link href={basePath} className="more">
          ← Back to Profile Management
        </Link>
        <nav className={`tabs ${pm.tabs}`} role="tablist" aria-label="Profile sections">
          {TABS.map((tab) => {
            const on = tab === activeTab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={on}
                className={on ? "on" : ""}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            );
          })}
        </nav>
      </div>

      {activeTab === "Basic info" ? (
        <BasicInfoTab onSaved={setRow} employeeRow={row} initialOpenEdit={!!openBasicInfoInEdit} />
      ) : null}
      {activeTab === "Job Details" ? <JobDetailsTab employeeId={row.id} /> : null}
      {activeTab === "Payroll" ? (
        <PayrollTab
          employeeId={row.id}
          employeeRow={row}
          onEditPersonalDetails={() => setActiveTab("Basic info")}
        />
      ) : null}
      {activeTab === "Attendance" ? (
        <AttendanceTab
          employeeId={row.id}
          employeeRow={row}
          onEditPersonalDetails={() => setActiveTab("Basic info")}
        />
      ) : null}
      {activeTab === "Documents" ? (
        <DocumentsTab
          employeeId={row.id}
          employeeRow={row}
          onEditPersonalDetails={() => setActiveTab("Basic info")}
        />
      ) : null}
      {activeTab === "Life cycle" ? (
        <LifecycleTab
          employeeId={row.id}
          employeeRow={row}
          onEditPersonalDetails={() => setActiveTab("Basic info")}
        />
      ) : null}
      {activeTab === "Asset" ? <AssetsTab employeeId={row.id} /> : null}
      {activeTab !== "Basic info" &&
      activeTab !== "Job Details" &&
      activeTab !== "Payroll" &&
      activeTab !== "Attendance" &&
      activeTab !== "Documents" &&
      activeTab !== "Life cycle" &&
      activeTab !== "Asset" ? (
        <div className="empty">
          {activeTab} will be available here.
        </div>
      ) : null}
    </div>
  );
}
