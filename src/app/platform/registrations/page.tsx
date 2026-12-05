import Link from "next/link";
import ReviewActions, { type Review } from "./ReviewActions";
import Image from "next/image";
import { ShieldCheck, ArrowLeft, Inbox } from "lucide-react";
import { HvIcon } from "@/features/hv/HvIcon";
import { backendResponse } from "@/lib/backend";
import styles from "./registrations.module.css";

type Registration = Record<string, string | number | boolean | null> & { review?: Review | null };
const groups: Record<string, string[]> = {
  Company: ["companyName", "legalEntityName", "industry", "companyRegistrationNumber", "gstNumber", "panNumber", "cinNumber", "companyWebsite", "yearOfEstablishment", "numberOfEmployees", "numberOfBranches", "headquartersLocation"],
  "Primary contact": ["primaryContactName", "primaryContactDesignation", "primaryContactEmail", "primaryContactMobile"],
  "Alternate contact": ["alternateContactName", "alternateContactDesignation", "alternateContactEmail", "alternateContactMobile"],
  "Registered address": ["registeredAddress", "registeredCity", "registeredState", "registeredCountry", "registeredPinCode"],
  "Corporate address": ["corporateSameAsRegistered", "corporateAddress", "corporateCity", "corporateState", "corporateCountry", "corporatePinCode"],
  Subscription: ["productRequired", "subscriptionPlan", "rmsUserCount", "hrmsUserCount", "expectedGoLiveDate", "status", "createdAt"],
};
const label = (key: string) => key.replace(/([A-Z])/g, " $1").replace(/^./, c => c.toUpperCase());
const display = (value: Registration[string]) => value === null || value === "" || value === undefined ? "Not provided" : typeof value === "boolean" ? value ? "Yes" : "No" : String(value).replaceAll("_", " ");

export default async function Registrations({ searchParams }: { searchParams: Promise<{ page?: string; q?: string }> }) {
  const params = await searchParams;
  const page = Math.max(1, Math.min(1000000, Number.parseInt(params.page || "1", 10) || 1));
  const q = (params.q || "").slice(0, 200);
  let result: Response | null = null;
  try { result = await backendResponse(`/api/platform/registrations?${new URLSearchParams({ page: String(page), q })}`); } catch { /* Show retry state below. */ }
  const data: { items: Registration[]; total: number } | null = result?.ok ? await result.json() : null;
  const href = (p: number) => `/platform/registrations?${new URLSearchParams({ page: String(p), q })}`;
  const denied = result?.status === 403;
  return <div className={styles.shell}><aside className={styles.sidebar} aria-label="Platform navigation">
    <Link href="/systems" className={styles.brand}><Image src="/brand/hirava-reference.png" alt="" width={43} height={26}/><span>Hirava<small>PLATFORM ADMIN</small></span></Link>
    <div className={styles.scope}><ShieldCheck size={16}/> Internal workspace</div>
    <p className={styles.navLabel}>COMPANY MANAGEMENT</p><Link className={styles.activeNav} href="/platform/registrations" aria-current="page"><Inbox size={19}/> Registrations</Link>
    <div className={styles.sidebarBottom}><ShieldCheck size={20}/><strong>Hirava staff only</strong><p>Company registration review, separate from customer workspaces.</p><Link href="/systems"><ArrowLeft size={16}/> Back to workspaces</Link></div>
    </aside><main className={`${styles.page} hv`} data-page="platform-registrations">
    {/* Content follows the approved prototype language (new screens/systems.html, account-access.html); data, links and review flow unchanged. */}
    <header className={styles.header}><span>Platform Admin <span className={styles.divider}>/</span> Registrations</span><span className={styles.secure}><HvIcon name="shield"/> Restricted workspace</span></header>
    <div className="ph"><div><span className={styles.eyebrow}>COMPANY ONBOARDING</span><h1>Company registrations</h1><p>Review the details and subscription preferences submitted by new companies.</p></div>{data && <div className="actions"><Link className="btn" href={href(page)}><HvIcon name="refresh"/>Refresh</Link></div>}</div>
    {!data ? <section className="card" role="status">
      <div className="ch"><span className="sq"><HvIcon name="lock"/></span><div style={{ flex: 1, minWidth: 0 }}><span className="chip amber">{denied ? "ACCESS NOT ENABLED" : result?.status === 401 ? "SIGN IN REQUIRED" : "CONNECTION UNAVAILABLE"}</span><h3 style={{ marginTop: 8 }}>{denied ? "Your account needs platform access" : result?.status === 401 ? "Sign in to your staff workspace" : "We couldn’t load registrations"}</h3><p>{denied ? "You’re signed in, but this account hasn’t been added to the Hirava platform team." : result?.status === 401 ? "Use your authorized Hirava staff account to review company registrations." : "The registration service is unavailable. Try again in a moment."}</p></div>
        <div className="r" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><Link className="btn primary" href={denied ? "/systems" : result?.status === 401 ? "/login?reason=session-expired&returnTo=%2Fplatform%2Fregistrations" : href(page)}>{denied ? "Back to workspaces" : result?.status === 401 ? "Sign in" : "Try again"}<HvIcon name="chev"/></Link>{denied && <Link className="btn" href={href(page)}><HvIcon name="refresh"/> Check access again</Link>}</div></div>
      <div className="info" style={{ marginTop: 14 }}><HvIcon name="shield"/><div><b>{denied ? "How to get access" : "Protected company information"}</b><br/>{denied ? "Ask the Hirava platform owner to authorize your existing login email. Company Admin permissions alone don’t grant access here." : "Registration details are available only to authorized Hirava staff."}</div></div>
    </section> : <>
      <section className="card flush">
        <form action="/platform/registrations" className="toolbar"><label htmlFor="company-search" className={styles.srOnly}>Find a company</label><span className="in-ico" style={{ flex: "1 1 260px", maxWidth: 360 }}><HvIcon name="search"/><input id="company-search" className="input" name="q" defaultValue={q} placeholder="Search company name" maxLength={200}/></span><button className="btn primary" type="submit">Search</button><span style={{ marginLeft: "auto", color: "var(--muted)", fontSize: 12 }}>{data.total} matching {data.total === 1 ? "request" : "requests"}</span></form>
      </section>
      <div className="info"><HvIcon name="alert"/>Review registrations and save approval decisions. Company login activation is a separate setup step.</div>
      {data.items.map(record => <article className="card" key={String(record.id)}>
        <div className="ch"><span className="sq"><HvIcon name="building"/></span><div style={{ flex: 1, minWidth: 0 }}><h3>{display(record.companyName)}</h3><p>{display(record.primaryContactName)} · {display(record.primaryContactEmail)}</p></div><div className="r"><span className="chip blue dot">{display(record.status)}</span></div></div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}><span className="tag">{display(record.productRequired)}</span><span className="tag">{display(record.subscriptionPlan)}</span><span className="tag">RMS users: {display(record.rmsUserCount)}</span><span className="tag">HRMS users: {display(record.hrmsUserCount)}</span></div>
        <details className={styles.details}><summary>View registration details</summary><div className={styles.groups}>{Object.entries(groups).map(([title, keys]) => <section key={title}><p className="sect">{title}</p><dl className="kv2">{keys.filter(key => key in record).map(key => <div key={key}><dt><small>{label(key)}</small></dt><dd>{display(record[key])}</dd></div>)}</dl></section>)}</div></details>
        {record.status !== "CONVERTED" && <ReviewActions id={String(record.id)} review={record.review || null}/>}
      </article>)}
      {!data.items.length && <div className="empty"><HvIcon name="inbox"/>No registration requests found{q ? " for this company name" : ""}.</div>}
      <nav className="card flush" aria-label="Registration pages"><div className="pager">{page > 1 ? <Link className="btn sm" href={href(page - 1)}>Previous</Link> : <span/>}<span>Page {page}</span>{page * 20 < data.total ? <Link className="btn sm" href={href(page + 1)}>Next</Link> : <span/>}</div></nav>
    </>}
    <footer className={styles.footer}>Hirava Platform <span>Company onboarding workspace</span></footer>
  </main></div>;
}
