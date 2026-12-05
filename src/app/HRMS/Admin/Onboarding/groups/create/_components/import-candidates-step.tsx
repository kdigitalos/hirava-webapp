"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { HvIcon } from "@/features/hv/HvIcon";

export type ImportCandidateRow = {
  id: string;
  name: string;
  email: string;
  role: string;
};

type ImportCandidatesStepProps = {
  candidates: ImportCandidateRow[];
  importBusy: boolean;
  onConfirmImport: () => void | Promise<void>;
  /** Import/API feedback (shown under the section title). */
  statusMessage?: string | null;
};

/**
 * Import Candidates tab — list, selection, and confirm (rows updated via parent).
 */
export function ImportCandidatesStep({
  candidates,
  importBusy,
  onConfirmImport,
  statusMessage,
}: ImportCandidatesStepProps) {
  const ids = useMemo(() => candidates.map((c) => c.id), [candidates]);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => {
    const valid = new Set(ids);
    setSelected((prev) => {
      const next = new Set<string>();
      for (const id of prev) {
        if (valid.has(id)) next.add(id);
      }
      return next;
    });
  }, [ids]);

  const allSelected =
    ids.length > 0 && ids.every((id) => selected.has(id));
  const someSelected = ids.some((id) => selected.has(id));

  function toggleAll() {
    setSelected((prev) => {
      if (ids.every((id) => prev.has(id))) {
        return new Set();
      }
      return new Set(ids);
    });
  }

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <section className="card flush">
      <div className="ch">
        <h3>Import Candidates</h3>
        <div className="r">
          <span className="chip">
            {candidates.length} {candidates.length === 1 ? "candidate" : "candidates"}
          </span>
        </div>
        <p>Quickly add new hires to the system · List of candidates</p>
      </div>
      {statusMessage ? (
        <div style={{ padding: "0 20px 14px" }}>
          <div className="info red" role="alert"><HvIcon name="alert" />{statusMessage}</div>
        </div>
      ) : null}

      <div className="tw">
        <table style={{ minWidth: 640 }}>
          <thead>
            <tr>
              <th scope="col" style={{ width: 48 }}>
                <span className="sr-only">Select all</span>
                <input
                  type="checkbox"
                  checked={allSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = someSelected && !allSelected;
                  }}
                  onChange={toggleAll}
                  className="chk"
                  aria-label="Select all candidates"
                />
              </th>
              <th scope="col">Candidate Name</th>
              <th scope="col">Email</th>
              <th scope="col">Role</th>
            </tr>
          </thead>
          <tbody>
            {candidates.length === 0 ? (
              <tr>
                <td colSpan={4}>
                  <div className="empty">
                    <HvIcon name="upload" />
                    <span>
                      No candidates yet. Use <b>Bulk Import</b> or <b>Import CSV</b> above to add people to this list.
                    </span>
                  </div>
                </td>
              </tr>
            ) : (
              candidates.map((row) => (
                <tr key={row.id}>
                  <td>
                    <input
                      type="checkbox"
                      checked={selected.has(row.id)}
                      onChange={() => toggleOne(row.id)}
                      className="chk"
                      aria-label={`Select ${row.name}`}
                    />
                  </td>
                  <td><b style={{ fontWeight: 600 }}>{row.name}</b></td>
                  <td>{row.email}</td>
                  <td>{row.role}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="df" style={{ justifyContent: "space-between", flexWrap: "wrap", alignItems: "center" }}>
        {candidates.length === 0 ? (
          <small style={{ maxWidth: 560, color: "var(--muted)", fontSize: 12 }}>
            No rows yet? You can still click Confirm Import to save this group as a draft and return to Groups, or use Bulk Import / Import CSV first to add people here.
          </small>
        ) : <span />}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link href="/Admin/Onboarding/groups" className="btn">
            Cancel
          </Link>
          <button
            type="button"
            disabled={importBusy}
            onClick={() => void onConfirmImport()}
            className="btn primary"
          >
            <HvIcon name="upload" />
            {importBusy ? "Saving…" : "Confirm Import"}
          </button>
        </div>
      </div>
    </section>
  );
}
