"use client";

// Privacy policy list: `card flush` with a one-row toolbar, `tw` table, status chips and `act` buttons
// (new screens/account-access.html table pattern). The delete confirmation is an HvDialog modal.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { HvIcon } from "@/features/hv/HvIcon";
import { Empty, HvDialog, kit } from "@/features/hr-operations/hv-kit";

import type { PrivacyPolicyRow } from "./mock-data";

export function PrivacyPolicyTable({ rows }: { rows: PrivacyPolicyRow[] }) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const searchTrim = search.trim();

  const filtered = useMemo(() => {
    const q = searchTrim.toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (row) =>
        row.title.toLowerCase().includes(q) ||
        row.description.toLowerCase().includes(q) ||
        row.type.toLowerCase().includes(q),
    );
  }, [rows, searchTrim]);

  const allVisibleChecked =
    filtered.length > 0 && filtered.every((r) => selected.has(r.id));

  function toggleAll() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allVisibleChecked) {
        filtered.forEach((r) => next.delete(r.id));
      } else {
        filtered.forEach((r) => next.add(r.id));
      }
      return next;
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
      <div className="toolbar">
        <div className="in-ico" style={{ flex: "1 1 320px", minWidth: 220 }}>
          <HvIcon name="search" />
          <input
            className="input"
            style={{ width: "100%" }}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Policies by title, type or description....."
            aria-label="Search policies"
          />
        </div>
      </div>

      <div className="tw">
        <table>
          <thead>
            <tr>
              <th style={{ width: 44 }}>
                <input type="checkbox" className="chk" checked={allVisibleChecked} onChange={toggleAll} aria-label="Select all visible policies" />
              </th>
              <th>Title</th>
              <th>Type</th>
              <th>Applicable To</th>
              <th>Last Updated</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.id}>
                <td>
                  <input type="checkbox" className="chk" checked={selected.has(row.id)} onChange={() => toggleOne(row.id)} aria-label={`Select ${row.title}`} />
                </td>
                <td className={kit.wrap} style={{ maxWidth: 420, minWidth: 260 }}>
                  <div className="who">
                    <span className="sq" style={{ width: 32, height: 32, borderRadius: 9 }}><HvIcon name="shield" /></span>
                    <div style={{ minWidth: 0 }}>
                      <b style={{ color: "var(--ink)" }}>{row.title}</b>
                      <small>{row.description}</small>
                    </div>
                  </div>
                </td>
                <td><span className="tag">{row.type}</span></td>
                <td>{row.applicableTo}</td>
                <td className={kit.num}>{row.lastUpdated}</td>
                <td>
                  <StatusPill status={row.status} />
                </td>
                <td>
                  <RowActions policyId={row.id} title={row.title} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 ? (
          <div style={{ padding: "14px 20px 20px" }}>
            <Empty icon={rows.length === 0 ? "file" : "search"}>
              {rows.length === 0
                ? "No privacy policies yet. Use Add New Policy to create one."
                : `No policies match "${searchTrim}".`}
            </Empty>
          </div>
        ) : null}
      </div>
    </section>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function RowActions({ policyId, title }: { policyId: string; title: string }) {
  const router = useRouter();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!deleteOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setDeleteOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [deleteOpen]);

  async function confirmDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/privacy-policies/${policyId}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        globalThis.alert(data?.error ?? "Delete failed");
        return;
      }
      setDeleteOpen(false);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <div className="act">
        <Link
          href={`/Admin/OrganizationSetup/privacy-policy/${policyId}/edit`}
          className="btn sm"
          title="Update title and content"
          aria-label={`Edit policy ${title}`}
        >
          <HvIcon name="edit" />
          Edit policy
        </Link>
        <button
          type="button"
          className="btn sm no"
          title="Remove from organization"
          aria-label={`Delete ${title}`}
          onClick={() => setDeleteOpen(true)}
        >
          <HvIcon name="trash" />
          Delete
        </button>
      </div>

      {deleteOpen ? (
        <HvDialog
          page="organization"
          icon="trash"
          title="Delete this policy?"
          titleId="delete-policy-title"
          onClose={() => !deleting && setDeleteOpen(false)}
          footer={
            <>
              <button type="button" className="btn" disabled={deleting} onClick={() => setDeleteOpen(false)}>
                Cancel
              </button>
              <button type="button" className="btn primary" style={{ background: "var(--red)", borderColor: "var(--red)" }} disabled={deleting} onClick={() => void confirmDelete()}>
                {deleting ? "Deleting…" : "Delete policy"}
              </button>
            </>
          }
        >
          <div className="info red">
            <HvIcon name="alert" />
            <span>
              <b>&quot;{title}&quot;</b> will be permanently removed. This action cannot be undone.
            </span>
          </div>
        </HvDialog>
      ) : null}
    </>
  );
}

function StatusPill({ status }: { status: PrivacyPolicyRow["status"] }) {
  const tone = status === "Active" ? "green" : status === "Draft" ? "amber" : "grey";
  return <span className={`chip ${tone} dot`}>{status}</span>;
}
