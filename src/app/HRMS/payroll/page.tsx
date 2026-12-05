"use client";

// Payroll workspace. Markup follows the approved prototype (new screens/payroll.html): salary structures, pay groups,
// statutory rules, employee payroll setup and the monthly payroll runs.
import { useEffect, useState } from "react";
import { hasRole, type RoleCarrier } from "@/lib/roles";
import { StatutoryRules } from "@/features/payroll/StatutoryRules";
import { PayrollProfiles } from "@/features/payroll/PayrollProfiles";
import { PayGroups } from "@/features/payroll/PayGroups";
import { PayrollRuns } from "@/features/payroll/PayrollRuns";
import { HvTabs } from "@/features/hr-operations/hv-kit";
import { StructureBuilder } from "./structure-builder";

type Tab = "runs" | "structures" | "groups" | "rules" | "employees";

export default function PayrollPage() {
  const [tab, setTab] = useState<Tab>("structures"), [me, setMe] = useState<RoleCarrier | null>(null);
  useEffect(() => {
    let active = true;
    // A notification link (?run=…) opens the payroll runs tab on that run.
    const fromLink = new URLSearchParams(window.location.search).get("run");
    fetch("/api/v1/auth/me", { cache: "no-store" }).then(r => r.ok ? r.json() : null)
      .then(v => { if (active) { setMe(v); if (fromLink) setTab("runs"); } }).catch(() => undefined);
    return () => { active = false; };
  }, []);
  const canManage = hasRole(me, "admin", "payroll_manager");
  return <div className="hv" data-page="payroll">
    <div className="ph"><div><span className="eyebrow">HRMS / PAYROLL</span><h1>Payroll workspace</h1><p>Monthly payroll runs, salary structures, statutory rules and each employee&apos;s payroll setup.</p></div><span className="chip" style={{ padding: "6px 12px" }}>Payroll</span></div>
    <HvTabs label="Payroll areas" value={tab} onChange={setTab}
      items={[["runs", "Payroll runs"], ["structures", "Salary structures"], ["groups", "Pay groups"], ["rules", "Statutory rules"], ["employees", "Employee payroll setup"]] as const} />
    {tab === "runs" && <PayrollRuns canManage={canManage} />}
    {tab === "structures" && <StructureBuilder />}
    {tab === "groups" && <PayGroups canManage={canManage} />}
    {tab === "rules" && <StatutoryRules canManage={canManage} />}
    {tab === "employees" && <PayrollProfiles canManage={canManage} />}
  </div>;
}
