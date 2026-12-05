"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "@/lib/toast";

import { usePagination } from "@/app/components/shell-table-pagination";
import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar } from "@/features/hv/primitives";

import { Pager, SectionTabs } from "../_components/hv-bits";
import css from "../_components/onboarding.module.css";
import { AddCandidateModal } from "./_components/add-candidate-modal";
import { BulkImportCandidatesModal } from "./_components/bulk-import-candidates-modal";
import { OnboardingChecklistModal } from "./_components/onboarding-checklist-modal";
import type { CandidateRow, CandidateStatus, NewCandidatePayload } from "./_lib/candidates-types";
import { ROLE_LABELS } from "./_lib/candidate-options";
import {
  mapApiCandidateRow,
  type OnboardingCandidateApiRow,
} from "./_lib/map-api-candidate-row";

const sectionTabs = [
  { href: "/Admin/Onboarding/groups", label: "Groups" },
  { href: "/Admin/Onboarding/candidates", label: "Candidates" },
  { href: "/Admin/Onboarding/templates", label: "Template" },
] as const;

function StatusBadge({ status }: { status: CandidateStatus }) {
  const tone: Record<CandidateStatus, string> = {
    invited: "chip blue dot",
    in_progress: "chip amber dot",
    completed: "chip green dot",
    withdrawn: "chip grey dot",
  };
  const label: Record<CandidateStatus, string> = {
    invited: "Invited",
    in_progress: "In progress",
    completed: "Completed",
    withdrawn: "Withdrawn",
  };
  return <span className={tone[status]}>{label[status]}</span>;
}

function RowActions({
  name,
  progress,
  onChecklist,
  onEdit,
  onDelete,
}: {
  name: string;
  progress: string;
  onChecklist: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="act" style={{ justifyContent: "flex-end", alignItems: "center" }}>
      <button type="button" className="chip" aria-label={`Onboarding checklist for ${name}`} onClick={onChecklist}>
        <HvIcon name="check" />
        Checklist{progress ? ` ${progress}` : ""}
      </button>
      <button type="button" className="ibtn" aria-label={`Edit ${name}`} onClick={onEdit}>
        <HvIcon name="edit" />
      </button>
      <button type="button" className="ibtn" aria-label={`Delete ${name}`} onClick={onDelete}>
        <HvIcon name="trash" />
      </button>
    </div>
  );
}

export default function OnboardingCandidatesPage() {
  const pathname = usePathname();
  const [addCandidateOpen, setAddCandidateOpen] = useState(false);
  const [bulkImportOpen, setBulkImportOpen] = useState(false);
  const [editingCandidate, setEditingCandidate] = useState<CandidateRow | null>(null);
  const [checklistFor, setChecklistFor] = useState<CandidateRow | null>(null);
  const [candidates, setCandidates] = useState<CandidateRow[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all-status");
  const [roleFilter, setRoleFilter] = useState<string>("all-roles");

  const loadCandidates = useCallback(async () => {
    setListError(null);
    setListLoading(true);
    try {
      const res = await fetch("/api/onboarding-candidates", { cache: "no-store" });
      if (!res.ok) {
        const j = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(j?.error ?? `Could not load candidates (${res.status})`);
      }
      const raw = (await res.json()) as OnboardingCandidateApiRow[];
      setCandidates(raw.map(mapApiCandidateRow));
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not load candidates";
      setListError(msg);
      setCandidates([]);
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCandidates();
  }, [loadCandidates]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return candidates.filter((r) => {
      if (statusFilter !== "all-status" && r.status !== statusFilter) return false;
      if (roleFilter !== "all-roles" && r.role !== roleFilter) return false;
      if (!q) return true;
      const blob = [
        r.name,
        r.email,
        r.candidateId,
        r.departmentLabel,
        r.roleLabel,
        r.managerLabel,
        r.template,
        r.probationLabel,
        r.description,
      ]
        .join(" ")
        .toLowerCase();
      return blob.includes(q);
    });
  }, [candidates, searchQuery, statusFilter, roleFilter]);

  const pager = usePagination(
    filtered,
    10,
    `${searchQuery}|${statusFilter}|${roleFilter}`,
  );

  async function handleCreated(payload: NewCandidatePayload) {
    const res = await fetch("/api/onboarding-candidates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: payload.email.trim(),
        name: payload.name.trim(),
        roleLabel: payload.roleLabel.trim(),
        status: "IN_PROGRESS",
        details: {
          startDateIso: payload.startDateIso,
          department: payload.department,
          departmentLabel: payload.departmentLabel,
          role: payload.role,
          roleLabel: payload.roleLabel,
          template: payload.template,
          probationPolicy: payload.probationPolicy,
          probationLabel: payload.probationLabel,
          manager: payload.manager,
          managerLabel: payload.managerLabel,
          description: payload.description,
        },
      }),
    });
    let bodyJson: { error?: string } = {};
    try {
      bodyJson = (await res.json()) as { error?: string };
    } catch {
      /* non-JSON body */
    }
    if (!res.ok) {
      throw new Error(
        typeof bodyJson.error === "string" && bodyJson.error.length > 0
          ? bodyJson.error
          : `Save failed (${res.status})`,
      );
    }
    toast.success("Candidate created successfully");
    await loadCandidates();
  }

  async function handleUpdated(recordId: string, payload: NewCandidatePayload) {
    const res = await fetch(`/api/onboarding-candidates/${recordId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: payload.email.trim(),
        name: payload.name.trim(),
        roleLabel: payload.roleLabel.trim(),
        details: {
          startDateIso: payload.startDateIso,
          department: payload.department,
          departmentLabel: payload.departmentLabel,
          role: payload.role,
          roleLabel: payload.roleLabel,
          template: payload.template,
          probationPolicy: payload.probationPolicy,
          probationLabel: payload.probationLabel,
          manager: payload.manager,
          managerLabel: payload.managerLabel,
          description: payload.description,
          fullName: payload.name.trim(),
        },
      }),
    });
    let bodyJson: { error?: string } = {};
    try {
      bodyJson = (await res.json()) as { error?: string };
    } catch {
      /* non-JSON body */
    }
    if (!res.ok) {
      throw new Error(
        typeof bodyJson.error === "string" && bodyJson.error.length > 0
          ? bodyJson.error
          : `Update failed (${res.status})`,
      );
    }
    toast.success("Candidate updated successfully");
    await loadCandidates();
  }

  async function handleDelete(recordId: string, name: string) {
    const ok = window.confirm(
      `Remove ${name.trim() || "this candidate"} from onboarding? This cannot be undone.`,
    );
    if (!ok) return;
    try {
      const res = await fetch(`/api/onboarding-candidates/${recordId}`, {
        method: "DELETE",
        cache: "no-store",
      });
      if (!res.ok && res.status !== 204) {
        let j: { error?: string } = {};
        try {
          j = (await res.json()) as { error?: string };
        } catch {
          /* ignore */
        }
        throw new Error(typeof j.error === "string" && j.error.length > 0 ? j.error : `Delete failed (${res.status})`);
      }
      toast.success("Candidate deleted successfully");
      await loadCandidates();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not delete candidate";
      toast.error(msg);
    }
  }

  return (
    <div className="hv" data-page="onboarding">
      <AddCandidateModal
        open={addCandidateOpen}
        candidateToEdit={editingCandidate}
        onClose={() => {
          setAddCandidateOpen(false);
          setEditingCandidate(null);
        }}
        onCreated={handleCreated}
        onUpdated={handleUpdated}
      />
      <BulkImportCandidatesModal
        open={bulkImportOpen}
        onClose={() => setBulkImportOpen(false)}
        onImported={async (createdCount) => {
          if (createdCount === 0) {
            toast.message(
              "No new candidates were imported. Rows may already exist or lacked name and email.",
            );
          } else {
            toast.success(
              createdCount === 1
                ? "Imported 1 candidate"
                : `Imported ${createdCount} candidates`,
            );
          }
          await loadCandidates();
        }}
      />

      {listError ? (
        <div className="info red" role="alert"><HvIcon name="alert" />{listError}</div>
      ) : null}
      <div className="ph">
        <SectionTabs pathname={pathname} tabs={sectionTabs} />
        <div className="actions">
          <button type="button" className="btn" onClick={() => setBulkImportOpen(true)}>
            <HvIcon name="upload" />
            Bulk Import
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              setEditingCandidate(null);
              setAddCandidateOpen(true);
            }}
          >
            <HvIcon name="plus" />
            Add Candidate
          </button>
        </div>
      </div>

      <section className="card flush">
        <div className="ch">
          <h3>Process Overview</h3>
          <p>
            {filtered.length} of {candidates.length} {candidates.length === 1 ? "candidate" : "candidates"}
          </p>
        </div>
        <div className="toolbar">
          <div className="in-ico" style={{ flex: "1 1 260px", maxWidth: 380 }}>
            <HvIcon name="search" />
            <input
              className="input"
              style={{ width: "100%" }}
              placeholder="Search candidates, email, ID, department, role…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <select className="input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all-status">All Status</option>
            <option value="invited">Invited</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
            <option value="withdrawn">Withdrawn</option>
          </select>
          <select className="input" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option value="all-roles">All Roles</option>
            {[...new Set(candidates.map((r) => r.role).filter(Boolean))].map((value) => (
              <option key={value} value={value}>
                {ROLE_LABELS[value] ?? value}
              </option>
            ))}
          </select>
        </div>
        <div className="tw">
          <table style={{ minWidth: 1380 }}>
            <thead>
              <tr>
                <th style={{ width: 56 }}>#</th>
                <th>Candidate</th>
                <th>Email</th>
                <th>Candidate ID</th>
                <th>Start Date</th>
                <th>Department</th>
                <th>Role</th>
                <th>Manager</th>
                <th>Template</th>
                <th>Probation</th>
                <th>Notes</th>
                <th>Status</th>
                <th>Last Activity</th>
                <th style={{ width: "1%", textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {listLoading ? (
                <tr>
                  <td colSpan={14}><div className="empty"><HvIcon name="clock" />Loading candidates…</div></td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={14}>
                    <div className="empty">
                      <HvIcon name="users" />
                      {candidates.length === 0
                        ? "No candidates yet. Add one with “Add Candidate”."
                        : "No candidates match your filters."}
                    </div>
                  </td>
                </tr>
              ) : (
                pager.pageItems.map((r, i) => (
                  <tr key={r.recordId}>
                    <td className={css.muted}>{pager.rangeStart + i}</td>
                    <td>
                      <div className="who"><Avatar name={r.name} /><b>{r.name}</b></div>
                    </td>
                    <td className={css.trunc} title={r.email}>{r.email}</td>
                    <td className="id-cell">{r.candidateId}</td>
                    <td>{r.startDate}</td>
                    <td>{r.departmentLabel}</td>
                    <td>{r.roleLabel}</td>
                    <td>{r.managerLabel}</td>
                    <td className={css.trunc} style={{ maxWidth: "10rem" }} title={r.template}>{r.template}</td>
                    <td className={css.trunc} style={{ maxWidth: "9rem" }} title={r.probationLabel}>{r.probationLabel}</td>
                    <td className={`${css.trunc} ${css.muted}`} style={{ maxWidth: "11rem" }} title={r.description || undefined}>
                      {r.description ? r.description : "—"}
                    </td>
                    <td><StatusBadge status={r.status} /></td>
                    <td>{r.lastActivity}</td>
                    <td>
                      <RowActions
                        name={r.name}
                        progress={r.checklist.length ? `${r.checklist.filter(item => item.done).length}/${r.checklist.length}` : ""}
                        onChecklist={() => setChecklistFor(r)}
                        onEdit={() => {
                          setEditingCandidate(r);
                          setAddCandidateOpen(true);
                        }}
                        onDelete={() => void handleDelete(r.recordId, r.name)}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {filtered.length > 0 ? (
          <Pager
            page={pager.page}
            pageCount={pager.pageCount}
            total={pager.total}
            rangeStart={pager.rangeStart}
            rangeEnd={pager.rangeEnd}
            onPageChange={pager.setPage}
            itemLabel="candidate"
          />
        ) : null}
      </section>
      {checklistFor && (
        <OnboardingChecklistModal
          candidate={checklistFor}
          onClose={() => setChecklistFor(null)}
          onChanged={() => void loadCandidates()}
        />
      )}
    </div>
  );
}
