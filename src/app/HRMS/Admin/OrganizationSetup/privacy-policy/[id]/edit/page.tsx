import { backendData } from "@/lib/backend";
import type { Metadata } from "next";
import { notFound } from "next/navigation";


import { PolicyForm, type PolicyFormInitial } from "@/app/Admin/OrganizationSetup/_components/policy-form";

export const metadata: Metadata = {
  title: "Edit Privacy Policy",
};

type PageProps = { params: Promise<{ id: string }> };

export default async function EditPrivacyPolicyPage(props: PageProps) {
  const { id } = await props.params;
  const row = await backendData<PolicyFormInitial | null>(`/api/privacy-policies/${encodeURIComponent(id)}`);
  if (!row) {
    notFound();
  }

  const initial: PolicyFormInitial = {
    title: row.title,
    policyType: row.policyType,
    applicableTo: row.applicableTo,
    description: row.description,
    content: row.content,
    regionSpecific: row.regionSpecific,
    status: row.status,
  };

  // Rendered inside the Organization Setup `.hv` layout; the form draws its own `ph` header.
  return <PolicyForm key={id} mode="edit" policyId={id} initial={initial} />;
}
