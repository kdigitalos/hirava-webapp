"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import PrivateLayout from "@/components/Layout/PrivateLayout";
import { useGetCandidatesByJobOpeningIdQuery } from "@/redux/services/candidatesApi";
import { PipelineBoard } from "@/features/pipeline/PipelineBoard";
import { ApplicantsWorkspace } from "@/features/applicants/ApplicantsWorkspace";
import { HvIcon } from "@/features/hv/HvIcon";

type Field = { name: string; label?: string; value: unknown; type?: string };
type Candidate = { id: number; status?: string | null; object?: Field[]; createdAt?: string };

/** Board keeps the drag-and-drop pipeline over the existing candidate feed. */
function Board({ jobId }: { jobId: string }) {
  const { data, isLoading, isError, refetch } = useGetCandidatesByJobOpeningIdQuery({ id: jobId });
  if (isLoading) return <div role="status" className="empty"><HvIcon name="clock" />Loading board…</div>;
  if (isError) return <div role="alert" className="info red" style={{ alignItems: "center" }}><HvIcon name="alert" />Could not load the board. <button data-ui="button" type="button" className="btn link" onClick={() => refetch()}>Try again</button></div>;
  const candidates: Candidate[] = data?.data?.candidates ?? [];
  return <PipelineBoard candidates={candidates} jobId={jobId} jobTitle={data?.data?.jobTitle || "Job applications"} onMoved={() => void refetch()} />;
}

export default function JobCandidates() {
  const { details } = useParams<{ details: string }>();
  const [view, setView] = useState<"ranked" | "board">("ranked");
  return <PrivateLayout>
    <ApplicantsWorkspace alias={details} view={view} onView={setView} board={view === "board" ? <Board jobId={details} /> : null} />
  </PrivateLayout>;
}
