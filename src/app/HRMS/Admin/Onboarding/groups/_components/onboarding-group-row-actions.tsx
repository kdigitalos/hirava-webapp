"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { HvIcon } from "@/features/hv/HvIcon";

import { HvPortal } from "../../_components/hv-bits";

import { OnboardingGroupDetailModal } from "./onboarding-group-detail-modal";
import { OnboardingGroupEditModal } from "./onboarding-group-edit-modal";

function DeleteGroupModal({
  name,
  onCancel,
  onConfirm,
  deleting,
}: {
  name: string;
  onCancel: () => void;
  onConfirm: () => void;
  deleting: boolean;
}) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !deleting) onCancel();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel, deleting]);

  return (
    <>
      <div className="scrim open" onClick={() => { if (!deleting) onCancel(); }} aria-hidden />
      <div className="modal open" role="dialog" aria-modal style={{ width: "min(448px, calc(100vw - 24px))", textAlign: "left" }}>
        <div className="dh" style={{ alignItems: "flex-start", borderBottom: 0 }}>
          <span className="sq ic-red"><HvIcon name="alert" /></span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h3>Delete onboarding group</h3>
            <p style={{ marginTop: 4, fontSize: 13, whiteSpace: "normal" }}>
              Are you sure you want to delete{" "}
              <b style={{ color: "var(--ink)" }}>“{name}”</b>?
              This will remove the group and all of its candidates. This action
              cannot be undone.
            </p>
          </div>
        </div>
        <div className="df">
          <button type="button" onClick={onCancel} disabled={deleting} className="btn">
            Cancel
          </button>
          <button type="button" onClick={onConfirm} disabled={deleting} className="btn no">
            {deleting ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
    </>
  );
}

export function OnboardingGroupRowActions({
  id,
  name,
  groupCode,
  progressPercent,
  currentTask,
}: {
  id: string;
  name: string;
  groupCode: string | null;
  progressPercent: number | null;
  currentTask: number | null;
}) {
  const router = useRouter();
  const [detailOpen, setDetailOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  function handleView() {
    setDetailOpen(true);
  }

  async function performDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/onboarding-groups/${id}`, {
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
      toast.success("Group deleted successfully");
      setDeleteOpen(false);
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not delete group");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      {(detailOpen || editOpen || deleteOpen) && (
        <HvPortal>
          {detailOpen && (
            <OnboardingGroupDetailModal
              groupId={id}
              onClose={() => setDetailOpen(false)}
            />
          )}
          {editOpen && (
            <OnboardingGroupEditModal
              id={id}
              name={name}
              initialGroupCode={groupCode}
              initialProgressPercent={progressPercent}
              initialCurrentTask={currentTask}
              onCancel={() => setEditOpen(false)}
              onSaved={() => {
                setEditOpen(false);
                toast.success("Group updated successfully");
                router.refresh();
              }}
            />
          )}
          {deleteOpen && (
            <DeleteGroupModal
              name={name}
              deleting={deleting}
              onCancel={() => setDeleteOpen(false)}
              onConfirm={() => void performDelete()}
            />
          )}
        </HvPortal>
      )}
      <div className="act" style={{ justifyContent: "flex-end" }}>
        <button type="button" onClick={handleView} className="ibtn" aria-label={`View ${name}`} title="View">
          <HvIcon name="eye" />
        </button>
        <button type="button" onClick={() => setEditOpen(true)} className="ibtn" aria-label={`Edit ${name}`} title="Edit">
          <HvIcon name="edit" />
        </button>
        <button type="button" onClick={() => setDeleteOpen(true)} className="ibtn" aria-label={`Delete ${name}`} title="Delete">
          <HvIcon name="trash" />
        </button>
      </div>
    </>
  );
}
