import { backendData } from "@/lib/backend";
import type { Metadata } from "next";
import Link from "next/link";

import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp } from "@/features/hv/primitives";
import type { PrivacyPolicyRow } from "../_components/mock-data";
import { PrivacyPolicyTable } from "../_components/privacy-policy-table";

export const metadata: Metadata = {
  title: "Privacy Policy",
};

function formatDate(d: Date): string {
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

function statusLabel(s: "ACTIVE" | "DRAFT" | "INACTIVE"): PrivacyPolicyRow["status"] {
  if (s === "ACTIVE") return "Active";
  if (s === "DRAFT") return "Draft";
  return "Inactive";
}

async function loadPolicies(): Promise<PrivacyPolicyRow[]> {
  const rows = await backendData<{ id: string; title: string; description: string; policyType: string; applicableTo: string; updatedAt: string; status: "ACTIVE" | "DRAFT" | "INACTIVE" }[]>("/api/privacy-policies");
  return rows.map(row => ({ id: row.id, title: row.title, description: row.description, type: row.policyType, applicableTo: row.applicableTo, lastUpdated: formatDate(new Date(row.updatedAt)), status: statusLabel(row.status) }));
}
export default async function PrivacyPolicyPage() {
  const policies = await loadPolicies();

  const kpis = [
    { label: "Total policies", icon: "shield", tone: "", value: policies.length },
    { label: "Active", icon: "check", tone: "ic-green", value: policies.filter(p => p.status === "Active").length },
    { label: "Drafts", icon: "edit", tone: "ic-amber", value: policies.filter(p => p.status === "Draft").length },
    { label: "Inactive", icon: "lock", tone: "ic-red", value: policies.filter(p => p.status === "Inactive").length },
  ];

  // Rendered inside the Organization Setup `.hv` layout (data-page "organization").
  return (
    <>
      <div className="ph">
        <div>
          <span className="crumb"><Link href="/Admin/OrganizationSetup/dashboard">Organization Setup</Link> / <b>Privacy Policy</b></span>
          <h1>Privacy Policy</h1>
          <p>Manage and monitor privacy policies</p>
        </div>
        <div className="actions">
          <Link href="/Admin/OrganizationSetup/privacy-policy/new" className="btn primary">
            <HvIcon name="plus" />
            Add New Policy
          </Link>
        </div>
      </div>

      {/* Counts of the policies themselves */}
      <div className="kpis">
        {kpis.map((k) => (
          <div key={k.label} className="card kpi lift">
            <div className="k-top"><span className={`k-ico ${k.tone}`.trim()}><HvIcon name={k.icon} /></span>{k.label}</div>
            <div className="k-val"><CountUp value={k.value} /></div>
          </div>
        ))}
      </div>

      <PrivacyPolicyTable rows={policies} />
    </>
  );
}
