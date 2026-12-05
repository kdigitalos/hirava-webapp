"use client";
import { useParams } from "next/navigation";
import JobWorkspace from "@/features/jobs/JobWorkspace";
import PrivateLayout from "@/components/Layout/PrivateLayout";
export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <PrivateLayout><JobWorkspace key={id} initialAlias={id} /></PrivateLayout>;
}
