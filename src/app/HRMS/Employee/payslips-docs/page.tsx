"use client";

import { useEffect, useState } from "react";

import { HvDialog, HvTabs } from "@/features/hr-operations/hv-kit";
import { HvIcon } from "@/features/hv/HvIcon";
import { PayslipBody, inr, type Line, type Slip } from "@/features/payroll/PayrollRuns";

type Tab = "My pay" | "Pay Structure" | "Documents";
type Compensation = { grossSalary: number | null; deductionsAmount: number | null; netPay: number | null; payFrequency: string; deductionsDescription: string };
type Finances = { employeeLinked: boolean; compensation: Compensation | null };
type Payslips = { employee_linked: boolean; payslips: Slip[] };
// The salary structure from the employee's payroll profile (what Payroll set up), when there is one.
type Structure = { name: string; effective_from: string; lines: Line[]; gross: string; deductions: string; net_take_home: string; annual_ctc: string; monthly_ctc: string } | null;
type Document = { id: string; title: string; originalFilename: string; documentType: string | null; category: string | null };
const tabs: Tab[] = ["My pay", "Pay Structure", "Documents"];
const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

export default function MyFinancesPage() {
  const [tab, setTab] = useState<Tab>("My pay");
  const [finances, setFinances] = useState<Finances | null>(null);
  const [payslips, setPayslips] = useState<Payslips | null>(null);
  const [structure, setStructure] = useState<Structure | undefined>(undefined);
  const [open, setOpen] = useState<Slip | null>(null);
  const [documents, setDocuments] = useState<Document[] | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const path = tab === "Documents" ? "/api/employee-documents" : "/api/views/employee-finances";
        const response = await fetch(path, { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("load");
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (tab === "Documents") {
          if (!Array.isArray(data)) throw new Error("documents");
          setDocuments(data);
        } else {
          if (typeof data.employeeLinked !== "boolean") throw new Error("finances");
          // Published payslips and the payroll structure; either may be unavailable without blocking the page.
          const [slips, mine] = await Promise.all([
            fetch("/api/payroll/me/payslips", { cache: "no-store", signal: controller.signal }).then(r => r.ok ? r.json() : null).catch(() => null),
            fetch("/api/payroll/me", { cache: "no-store", signal: controller.signal }).then(r => r.ok ? r.json() : null).catch(() => null)]);
          if (controller.signal.aborted) return;
          setPayslips(slips && Array.isArray(slips.payslips) ? slips : { employee_linked: data.employeeLinked, payslips: [] });
          setStructure(mine?.structure ?? null);
          setFinances(data);
        }
      } catch {
        if (!controller.signal.aborted) setError("We couldn’t load your records. Please try again.");
      }
    }
    void load();
    return () => controller.abort();
  }, [tab, attempt]);

  function reload(nextTab: Tab = tab) {
    setError(""); setDownloadError(""); setFinances(null); setDocuments(null); setPayslips(null); setStructure(undefined);
    setTab(nextTab); setAttempt((value) => value + 1);
  }

  async function download(record: Document) {
    setDownloading(record.id); setDownloadError("");
    try {
      const response = await fetch(`/api/employee-documents/${encodeURIComponent(record.id)}/download?download=1`, { cache: "no-store" });
      if (!response.ok) throw new Error("download");
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url; link.download = record.originalFilename || record.title;
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setDownloadError("The document couldn’t be downloaded. Please try again.");
    } finally { setDownloading(null); }
  }

  const loading = !error && (tab === "Documents" ? documents === null : finances === null);
  const pay = finances?.compensation;
  // Markup follows the prototype language (new screens/self-service.html). Also mounted by the
  // Admin ESS route (inside its `.hv`); the Employee layout is not `.hv`, so this page has its own root.
  return (
    <div className="hv" data-page="self-service">
      <div className="ph">
        <div><h1>My Finances</h1><p>Your payslips, salary structure and documents.</p></div>
        <HvTabs label="Finance sections" items={tabs.map((item) => [item, item] as const)} value={tab} onChange={(item) => reload(item)} />
      </div>
      <section aria-label={tab} aria-busy={loading} className="col">
        {error ? <div role="alert" className="info red">
          <HvIcon name="alert" /><span style={{ flex: 1 }}>{error}</span>
          <button type="button" onClick={() => reload()} className="btn sm"><HvIcon name="refresh" />Try again</button>
        </div> : loading ? <div role="status" className="empty"><HvIcon name="clock" />Loading your records…</div>
        : tab === "Documents" ? <>
          {downloadError && <div role="alert" className="info red"><HvIcon name="alert" />{downloadError}</div>}
          {documents?.length ? <div className="card">
            <div className="list">
              {documents.map((record) => <div key={record.id} className="li">
                <span className="sq"><HvIcon name="file" /></span>
                <div className="t"><b style={{ whiteSpace: "normal", overflowWrap: "anywhere" }}>{record.title || record.originalFilename}</b>
                  <small>{record.documentType || record.category || "Document"}</small></div>
                <button type="button" disabled={downloading !== null} onClick={() => void download(record)} className="btn sm">
                  <HvIcon name="download" />{downloading === record.id ? "Downloading…" : "Download"}</button>
              </div>)}
            </div>
          </div> : <Empty title="No documents uploaded" text="Documents will appear here when they are added to your employee record." />}
        </> : !finances?.employeeLinked ? <Empty title="Employee profile not linked" text="Ask HR to link your login to your employee record so you can see your compensation details." />
        : tab === "My pay" ? (payslips?.payslips.length ? <div className="card flush">
          <div className="tw"><table data-ui="table"><thead><tr><th>Month</th><th>Days paid</th><th className="opt">Gross</th><th className="opt">Deductions</th><th>Net pay</th><th>Payslip</th></tr></thead>
            <tbody>{payslips.payslips.map(slip => <tr key={slip.id}>
              <td><b>{slip.label}</b></td><td>{slip.paid_days} / {slip.days_in_period}</td>
              <td className="opt">{inr(slip.gross)}</td><td className="opt">{inr(slip.deductions)}</td><td><b>{inr(slip.net_pay)}</b></td>
              <td><button type="button" className="btn sm" onClick={() => setOpen(slip)}><HvIcon name="eye" />View</button></td></tr>)}</tbody></table></div>
        </div> : <Empty title="No payslips yet" text="Your payslip appears here once Payroll publishes the month's payroll. You will get a notification." />)
        : structure ? <>
          <div className="info"><HvIcon name="help" />Your current salary structure ({structure.name}), as set up by Payroll. Each month&apos;s payslip may differ for unpaid leave, taxes and adjustments.</div>
          <div className="kpis">
            {([["Monthly gross", structure.gross, "wallet", ""], ["Monthly deductions", structure.deductions, "receipt", "ic-amber"], ["Take-home (before tax)", structure.net_take_home, "check", "ic-green"], ["Annual CTC", structure.annual_ctc, "chart", ""]] as const).map(([label, amount, icon, tone]) =>
              <div key={label} className="card kpi lift"><div className="k-top"><span className={`k-ico ${tone}`}><HvIcon name={icon} /></span>{label}</div><div className="k-val">{inr(amount)}</div></div>)}
          </div>
          <div className="card flush"><div className="tw"><table data-ui="table"><thead><tr><th>Component</th><th>Type</th><th>Per month</th><th className="opt">Per year</th></tr></thead>
            <tbody>{structure.lines.filter(line => Number(line.amount) > 0).map(line => <tr key={line.code}><td>{line.name}</td>
              <td>{({ earning: "Earning", deduction: "Deduction", employer: "Paid by the company", reimbursement: "Reimbursement", benefit: "Benefit", variable: "Variable pay" } as Record<string, string>)[line.kind] ?? line.kind}</td>
              <td>{inr(line.amount)}</td><td className="opt">{inr(Number(line.amount) * 12)}</td></tr>)}</tbody></table></div></div>
        </> : <>
          <div className="info"><HvIcon name="help" />Recorded by HR. These values are compensation details, not confirmation of salary payment.</div>
          <div className="kpis">
            {([["Gross salary", pay?.grossSalary, "wallet", ""], ["Deductions", pay?.deductionsAmount, "receipt", "ic-amber"], ["Net pay", pay?.netPay, "check", "ic-green"]] as const).map(([label, amount, icon, tone]) =>
              <div key={label} className="card kpi lift">
                <div className="k-top"><span className={`k-ico ${tone}`}><HvIcon name={icon} /></span>{label}</div>
                <div className="k-val">{typeof amount === "number" && Number.isFinite(amount) ? currency.format(amount) : "Not provided"}</div>
              </div>)}
          </div>
          <div className="card">
            <div className="kv2" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))" }}>
              <div><small>Pay frequency</small><b>{pay?.payFrequency || "Not provided"}</b></div>
              <div><small>Deduction details</small><b style={{ whiteSpace: "pre-wrap" }}>{pay?.deductionsDescription || "Not provided"}</b></div>
            </div>
          </div>
        </>}
      </section>
      {open && <HvDialog page="self-service" title={`Payslip · ${open.label}`} icon="receipt" wide onClose={() => setOpen(null)}
        footer={<><button type="button" className="btn" onClick={() => setOpen(null)}>Close</button>
          <button type="button" className="btn primary" onClick={() => window.print()}><HvIcon name="download" />Print or save as PDF</button></>}>
        <PayslipBody slip={open} />
      </HvDialog>}
    </div>
  );
}
function Empty({ title, text }: { title: string; text: string }) {
  return <div className="empty"><HvIcon name="inbox" /><span><b style={{ color: "var(--ink)" }}>{title}</b> · {text}</span></div>;
}
