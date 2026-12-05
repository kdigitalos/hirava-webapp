"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "@/lib/toast";
import { useOrgOptions, withCurrent } from "@/features/org/useOrgOptions";
import { HvIcon } from "@/features/hv/HvIcon";

import css from "../../_components/onboarding.module.css";
import { inputClass, selectClass } from "../../_components/fields";
import { GroupFormPreviewPanel } from "./_components/group-form-preview-panel";
import {
  ImportCandidatesStep,
  type ImportCandidateRow,
} from "./_components/import-candidates-step";
import { parseCandidateRowsFromCsv } from "./_components/parse-candidates-csv";
import { NotificationsStep } from "./_components/notifications-step";
import { PoliciesStep } from "./_components/policies-step";
import { ScheduleDateField } from "./_components/schedule-date-field";

const formStepTabs = [
  { id: "general", label: "General" },
  { id: "schedule", label: "Schedule" },
  { id: "policies", label: "Policies" },
  { id: "notifications", label: "Notifications" },
  { id: "import", label: "Import Candidates" },
] as const;

export default function CreateOnboardingGroupPage() {
  const router = useRouter();
  const org = useOrgOptions();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeStep, setActiveStep] =
    useState<(typeof formStepTabs)[number]["id"]>("general");
  const [groupName, setGroupName] = useState("");
  const [role, setRole] = useState("");
  const [location, setLocation] = useState("");
  const [manager, setManager] = useState("");
  const [department, setDepartment] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [probationPolicy, setProbationPolicy] = useState("");
  const [autoConvertCandidates, setAutoConvertCandidates] = useState(true);
  const [templateSource, setTemplateSource] = useState("");
  const [additionalRecipients, setAdditionalRecipients] = useState("");
  const [progressPercent, setProgressPercent] = useState<string>("");
  const [currentTask, setCurrentTask] = useState<string>("");
  const [importCandidates, setImportCandidates] = useState<
    ImportCandidateRow[]
  >([]);
  const [savedGroupId, setSavedGroupId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const importCandidatesRef = useRef(importCandidates);
  importCandidatesRef.current = importCandidates;
  const bulkFileInputRef = useRef<HTMLInputElement>(null);
  const csvFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    let templateId: string | null = null;
    try {
      templateId = sessionStorage.getItem("hirava:pendingGroupTemplateId");
      if (templateId) {
        sessionStorage.removeItem("hirava:pendingGroupTemplateId");
      }
    } catch {
      templateId = null;
    }
    if (!templateId) return undefined;
    void (async () => {
      const res = await fetch(`/api/onboarding-templates/${templateId}`, {
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok || cancelled) return;
      const row = (await res.json().catch(() => null)) as { name?: string } | null;
      if (cancelled || !row?.name) return;
      const name = String(row.name).trim();
      if (!name) return;
      setTemplateSource((prev) => (prev.trim() ? prev : name));
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function buildGroupPayload(status: "DRAFT" | "ACTIVE") {
    return {
      name: groupName.trim() || undefined,
      description: description.trim() || null,
      roleLabel: role || null,
      location: location || null,
      manager: manager || null,
      department: department || null,
      autoConvert: autoConvertCandidates,
      status,
      windowStart: startDate || null,
      windowEnd: endDate || null,
      probationPolicy: probationPolicy.trim() || null,
      templateSource: templateSource.trim() || null,
      additionalRecipients: additionalRecipients.trim() || null,
      progressPercent:
        progressPercent.trim() === "" ? null : Number(progressPercent),
      currentTask: currentTask.trim() === "" ? null : Number(currentTask),
    };
  }

  async function ensureDraftGroup(): Promise<string> {
    if (savedGroupId) {
      const res = await fetch(`/api/onboarding-groups/${savedGroupId}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildGroupPayload("DRAFT")),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(err?.error ?? `Update failed (${res.status})`);
      }
      return savedGroupId;
    }
    const res = await fetch("/api/onboarding-groups", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildGroupPayload("DRAFT")),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      throw new Error(err?.error ?? `Create failed (${res.status})`);
    }
    const row = (await res.json()) as { id: string };
    setSavedGroupId(row.id);
    return row.id;
  }

  function filterNewImportRows(
    parsed: { name: string; email: string; role: string }[],
    prev: ImportCandidateRow[],
  ) {
    const seen = new Set(
      prev.map((c) => c.email.toLowerCase().trim()).filter(Boolean),
    );
    const out: { name: string; email: string; role: string }[] = [];
    for (const r of parsed) {
      const em = r.email.toLowerCase().trim();
      const name = r.name.trim();
      if (!name || !em || !em.includes("@")) continue;
      if (seen.has(em)) continue;
      seen.add(em);
      out.push({ name: r.name, email: r.email, role: r.role });
    }
    return out;
  }

  async function persistImportedRows(
    parsed: { name: string; email: string; role: string }[],
  ) {
    if (parsed.length === 0) {
      setError(
        "No rows were read from the file. Use comma or semicolon-separated columns with Candidate Name and Email (Role optional), or save as CSV UTF-8 from Excel.",
      );
      return;
    }
    const newRows = filterNewImportRows(parsed, importCandidatesRef.current);
    if (newRows.length === 0) {
      setError(
        "No new candidates to import. Each row needs a name and a valid email (with @). Check for duplicate emails or try a UTF-8 CSV with Name and Email columns.",
      );
      return;
    }
    setImporting(true);
    setError(null);
    try {
      const groupId = await ensureDraftGroup();
      const res = await fetch("/api/onboarding-candidates/bulk", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupId,
          candidates: newRows.map((r) => ({
            name: r.name.trim(),
            email: r.email.trim(),
            roleLabel: r.role.trim() || null,
          })),
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(err?.error ?? `Import failed (${res.status})`);
      }
      const data = (await res.json()) as {
        created: {
          id: string;
          name: string;
          email: string;
          roleLabel: string | null;
        }[];
      };
      if (data.created.length === 0) {
        setError(
          "No rows were saved. They may already exist for this group, or the database rejected them.",
        );
        return;
      }
      setImportCandidates((prev) => [
        ...prev,
        ...data.created.map((c) => ({
          id: c.id,
          name: c.name,
          email: c.email,
          role: c.roleLabel ?? "",
        })),
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import failed");
    } finally {
      setImporting(false);
    }
  }

  /** Saves the draft group (if needed) and returns to the groups list. Works with or without imported candidates. */
  async function confirmImport() {
    setImporting(true);
    setError(null);
    try {
      await ensureDraftGroup();
      router.push("/Admin/Onboarding/groups");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not finish import");
    } finally {
      setImporting(false);
    }
  }

  const previewName = groupName.trim() || "Untitled Group";
  const previewRoleLocation =
    role || location
      ? `${role || "No role"} · ${location || "No location"}`
      : "No role · No location";
  const previewManager = manager || "No manager assigned";

  async function saveGroup(status: "DRAFT" | "ACTIVE") {
    if (status === "ACTIVE" && !groupName.trim()) {
      setError("Enter a group name before activating.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = buildGroupPayload(status);
      const res = savedGroupId
        ? await fetch(`/api/onboarding-groups/${savedGroupId}`, {
            method: "PATCH",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await fetch("/api/onboarding-groups", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(err?.error ?? `Save failed (${res.status})`);
      }
      if (!savedGroupId) {
        const row = (await res.json()) as { id: string };
        setSavedGroupId(row.id);
      }
      toast.success(savedGroupId ? "Group updated successfully" : "Group created successfully");
      router.push("/Admin/Onboarding/groups");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  const previewPanel = (
    <GroupFormPreviewPanel
      previewName={previewName}
      previewRoleLocation={previewRoleLocation}
      previewManager={previewManager}
      autoConvertEnabled={autoConvertCandidates}
    />
  );

  return (
    <div className="hv" data-page="onboarding">
      <div className="ph">
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, fontSize: 13, color: "var(--muted)" }}>
          <Link href="/Admin/Onboarding/groups" className="more">
            ← Groups
          </Link>
          <span aria-hidden style={{ color: "var(--muted-2)" }}>/</span>
          <b style={{ color: "var(--ink)", fontWeight: 600 }}>Create group</b>
        </div>
        <div className="actions">
          <Link href="/Admin/Onboarding/groups" className="btn">
            <HvIcon name="chev" className={css.flip} />
            Back
          </Link>
        </div>
      </div>

      <div className="ph" style={{ gap: 12 }}>
        <nav className="tabs" aria-label="Group form steps">
          {formStepTabs.map((tab, i) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setError(null);
                setActiveStep(tab.id);
              }}
              aria-current={activeStep === tab.id ? "step" : undefined}
              className={activeStep === tab.id ? "on" : ""}
              style={activeStep === tab.id ? { background: "#fff", boxShadow: "0 2px 6px #33265b14" } : undefined}
            >
              <span aria-hidden className={`${css.stepNo} ${activeStep === tab.id ? css.stepOn : ""}`}>
                {i + 1}
              </span>
              {tab.label}
            </button>
          ))}
        </nav>
        <div className="actions" style={{ alignItems: "center" }}>
          {error && activeStep !== "import" ? (
            <span className="chip red" role="alert" style={{ whiteSpace: "normal" }}>
              {error}
            </span>
          ) : null}
          {activeStep === "import" ? (
            <>
              <input
                ref={bulkFileInputRef}
                type="file"
                accept=".csv,text/csv"
                multiple
                className="sr-only"
                tabIndex={-1}
                aria-hidden
                onChange={(e) => {
                  const { files } = e.target;
                  e.target.value = "";
                  if (!files?.length) return;
                  void (async () => {
                    try {
                      setError(null);
                      const merged: {
                        name: string;
                        email: string;
                        role: string;
                      }[] = [];
                      for (const file of Array.from(files)) {
                        const text = await file.text();
                        merged.push(...parseCandidateRowsFromCsv(text));
                      }
                      await persistImportedRows(merged);
                    } catch (err) {
                      setError(
                        err instanceof Error
                          ? err.message
                          : "Bulk import failed",
                      );
                    }
                  })();
                }}
              />
              <input
                ref={csvFileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="sr-only"
                tabIndex={-1}
                aria-hidden
                onChange={(e) => {
                  const { files } = e.target;
                  e.target.value = "";
                  if (!files?.length) return;
                  void (async () => {
                    try {
                      setError(null);
                      const text = await files[0]!.text();
                      await persistImportedRows(
                        parseCandidateRowsFromCsv(text),
                      );
                    } catch (err) {
                      setError(
                        err instanceof Error ? err.message : "CSV import failed",
                      );
                    }
                  })();
                }}
              />
              <button
                type="button"
                disabled={importing}
                className="btn primary"
                onClick={() => bulkFileInputRef.current?.click()}
              >
                <HvIcon name="upload" />
                Bulk Import
              </button>
              <button
                type="button"
                disabled={importing}
                className="btn primary"
                onClick={() => csvFileInputRef.current?.click()}
              >
                <HvIcon name="file" />
                Import CSV
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveGroup("DRAFT")}
                className="btn"
              >
                {saving ? "Saving…" : "Save Draft"}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveGroup("ACTIVE")}
                className="btn primary"
              >
                <HvIcon name="plus" />
                Save &amp; Activate
              </button>
            </>
          )}
        </div>
      </div>

      {activeStep !== "import" ? previewPanel : null}

      {activeStep === "general" ? (
          <section className="card">
            <div className="ch"><h3>Basic Information</h3></div>
            <div className={`form ${css.four}`}>
              <label className={`f ${css.span2}`}>
                <span className={css.fl}>Group Name</span>
                <input
                  type="text"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="Enter template Name"
                  className={inputClass}
                  autoComplete="off"
                />
              </label>

              <label className="f">
                <span className={css.fl}>Role</span>
                <select value={role} onChange={(e) => setRole(e.target.value)} className={selectClass}>
                  <option value="">Select role</option>
                  {withCurrent(org.roles, role).map(value => <option key={value} value={value}>{value}</option>)}
                </select>
              </label>
              <label className="f">
                <span className={css.fl}>Location</span>
                <select value={location} onChange={(e) => setLocation(e.target.value)} className={selectClass}>
                  <option value="">Select Location</option>
                  {withCurrent(org.locations, location).map(value => <option key={value} value={value}>{value}</option>)}
                  <option value="Remote">Remote</option>
                </select>
              </label>
              <label className="f">
                <span className={css.fl}>Manager</span>
                <select value={manager} onChange={(e) => setManager(e.target.value)} className={selectClass}>
                  <option value="">Select Manager</option>
                  {withCurrent(org.managers, manager).map(value => <option key={value} value={value}>{value}</option>)}
                </select>
              </label>
              <label className="f">
                <span className={css.fl}>Department</span>
                <select value={department} onChange={(e) => setDepartment(e.target.value)} className={selectClass}>
                  <option value="">Select Department</option>
                  {withCurrent(org.departments, department).map(value => <option key={value} value={value}>{value}</option>)}
                </select>
              </label>

              <label className="f">
                <span className={css.fl}>Progress (%)</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={progressPercent}
                  onChange={(e) => setProgressPercent(e.target.value)}
                  placeholder="e.g. 78"
                  className={inputClass}
                />
              </label>
              <label className="f">
                <span className={css.fl}>Current Task</span>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={currentTask}
                  onChange={(e) => setCurrentTask(e.target.value)}
                  placeholder="e.g. 3"
                  className={inputClass}
                />
              </label>

              <label className="f full">
                <span className={css.fl}>Description</span>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Enter template description"
                  rows={3}
                />
              </label>
            </div>
          </section>
      ) : activeStep === "schedule" ? (
          <section className="card">
            <div className="ch"><h3>Start Window</h3></div>
            <div className="form">
              <ScheduleDateField
                label="Start Date"
                value={startDate}
                onChange={setStartDate}
                required
              />
              <ScheduleDateField
                label="End Date"
                value={endDate}
                onChange={setEndDate}
                required
              />
            </div>
          </section>
      ) : activeStep === "policies" ? (
          <PoliciesStep
            probationPolicy={probationPolicy}
            onProbationPolicyChange={setProbationPolicy}
            autoConvertCandidates={autoConvertCandidates}
            onAutoConvertCandidatesChange={setAutoConvertCandidates}
            templateSource={templateSource}
            onTemplateSourceChange={setTemplateSource}
          />
      ) : activeStep === "notifications" ? (
          <NotificationsStep
            additionalRecipients={additionalRecipients}
            onAdditionalRecipientsChange={setAdditionalRecipients}
          />
      ) : activeStep === "import" ? (
        <ImportCandidatesStep
          candidates={importCandidates}
          importBusy={importing}
          onConfirmImport={confirmImport}
          statusMessage={error}
        />
      ) : null}
    </div>
  );
}
