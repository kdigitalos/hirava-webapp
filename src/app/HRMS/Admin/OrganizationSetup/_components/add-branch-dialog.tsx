"use client";

import { useState } from "react";

import { HvIcon } from "@/features/hv/HvIcon";

import { BranchFormModal } from "./branch-form-modal";

export function AddBranchDialog({ onCreated }: { onCreated?: () => void }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn primary">
        <HvIcon name="plus" />
        Add Branch
      </button>
      <BranchFormModal
        mode="create"
        open={open}
        onClose={() => setOpen(false)}
        onSaved={() => {
          onCreated?.();
          setOpen(false);
        }}
      />
    </>
  );
}
