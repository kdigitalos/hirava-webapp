"use client";

import Link from "next/link";
import Image from "next/image";
import { HeaderClient } from "@/app/components/HeaderClient";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { LayoutDashboard, BriefcaseBusiness, Users, FileText, CalendarDays, ChartNoAxesCombined, Settings2, Wallet, UserRoundPlus, DoorOpen, Package, CircleHelp, ShieldCheck, Search, PanelLeftClose, Menu, X, LogOut, ArrowUpRight, Layers, ChevronRight, TrendingUp } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { hasRole, roleLabels, rolesOf, workspaceAccess, type RoleCarrier } from "@/lib/roles";
import "./workspace.css";
import "./theme.css";
import "./theme-palette.css";
import "@/styles/hv.css";
import { initialsOf } from "@/lib/initials";

type Nav = { label: string; href: string; icon: LucideIcon; prefix?: string };
const rms: Nav[] = [
  { label: "Dashboard", href: "/RMS/dashboard", icon: LayoutDashboard },
  { label: "Job openings", href: "/RMS/job-openings", icon: BriefcaseBusiness },
  { label: "Candidates", href: "/RMS/candidates", icon: Users },
  { label: "Résumé repository", href: "/RMS/resumes", icon: FileText },
  { label: "Talent sources", href: "/RMS/talent-sources", icon: Layers },
  { label: "Interviews", href: "/RMS/interviews", icon: CalendarDays },
  { label: "Analytics", href: "/RMS/analytics", icon: ChartNoAxesCombined },
  { label: "Operations", href: "/RMS/operations", icon: Settings2 },
  { label: "Feedback tasks", href: "/RMS/feedback", icon: CircleHelp },
  { label: "Data privacy", href: "/RMS/data-privacy", icon: ShieldCheck },
];
const hrms: Nav[] = [
  { label: "Dashboard", href: "/HRMS/Admin/dashboard", icon: LayoutDashboard },
  { label: "Employee Management", href: "/HRMS/Admin/EmployeeManagement/employee-directory", prefix: "/HRMS/Admin/EmployeeManagement", icon: Users },
  { label: "Attendance & leave", href: "/HRMS/Admin/AttendanceLeave/times-attendance-tracker", prefix: "/HRMS/Admin/AttendanceLeave", icon: CalendarDays },
  { label: "Payroll", href: "/HRMS/payroll", icon: Wallet },
  { label: "On Boarding", href: "/HRMS/Admin/Onboarding/dashboard", prefix: "/HRMS/Admin/Onboarding", icon: UserRoundPlus },
  { label: "Exit Management", href: "/HRMS/Admin/ExitManagement/dashboard", prefix: "/HRMS/Admin/ExitManagement", icon: DoorOpen },
  { label: "Employee Self service", href: "/HRMS/Admin/EmployeeSelfService/dashboard", prefix: "/HRMS/Admin/EmployeeSelfService", icon: Layers },
  { label: "Asset Management", href: "/HRMS/Admin/AssetManagement/asset-categories", prefix: "/HRMS/Admin/AssetManagement", icon: Package },
  { label: "Ask Me", href: "/HRMS/Admin/AskMe/dashboard", prefix: "/HRMS/Admin/AskMe", icon: CircleHelp },
  { label: "Organization Setup", href: "/HRMS/Admin/OrganizationSetup/company-profile", prefix: "/HRMS/Admin/OrganizationSetup", icon: ShieldCheck },
  { label: "Recruitment", href: "/HRMS/Admin/Recruitment/job-openings", prefix: "/HRMS/Admin/Recruitment", icon: BriefcaseBusiness },
  { label: "Account Access", href: "/HRMS/Admin/OrganizationSetup/user-access", icon: ShieldCheck },
];
const employee: Nav[] = [
  { label: "My dashboard", href: "/HRMS/Employee/Dashboard", icon: LayoutDashboard },
  { label: "My profile", href: "/HRMS/Employee/my-profile", icon: Users },
  { label: "Leave & attendance", href: "/HRMS/Employee/leaves-management", icon: CalendarDays },
  { label: "Payslips & documents", href: "/HRMS/Employee/payslips-docs", icon: Wallet },
  { label: "Claims", href: "/HRMS/Employee/reimbursements-claims", icon: BriefcaseBusiness },
  { label: "My tasks", href: "/HRMS/Employee/my-tasks", icon: Layers },
  { label: "Performance", href: "/HRMS/Employee/performance-hub", icon: ChartNoAxesCombined },
  { label: "Job Openings", href: "/HRMS/Employee/job-openings", icon: BriefcaseBusiness },
  { label: "Helpdesk", href: "/HRMS/Employee/ask-me/dashboard", icon: CircleHelp },
];

const teamApprovals: Nav = { label: "Team approvals", href: "/HRMS/Employee/team-leave-approvals", icon: UserRoundPlus };
const payroll: Nav = { label: "Payroll", href: "/HRMS/payroll", icon: Wallet };
const claimsReview: Nav = { label: "Claims review", href: "/HRMS/claims-review", icon: BriefcaseBusiness };
const taxDeclarations: Nav = { label: "Tax declarations", href: "/HRMS/tax-declarations", icon: Wallet };
const jobChanges: Nav = { label: "Promotions & transfers", href: "/HRMS/job-changes", icon: TrendingUp };
const reviews: Nav = { label: "Performance reviews", href: "/HRMS/reviews", icon: ChartNoAxesCombined };

export function WorkspaceShell({ children, module, name = "Hirava user", user }: { children: ReactNode; module: "RMS" | "HRMS"; name?: string; user?: RoleCarrier | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false), [search, setSearch] = useState(""), [compact, setCompact] = useState(false);
  const access = workspaceAccess(user);
  // HR operators get the admin menu; everyone else gets self-service plus the extras they hold.
  const linked = hasRole(user, "employee");
  const hrNav = access.hrAdmin
    ? [...hrms.filter(item => (item.label !== "Account Access" || access.accountAdmin) && (item.label !== "Payroll" || access.payroll)), jobChanges, reviews, taxDeclarations]
    // Self-service pages need a linked employee record; a finance or payroll login without one gets only its work pages.
    : [...(linked ? [...employee, reviews] : []), ...(linked || hasRole(user, "finance") ? [taxDeclarations] : []), ...(access.teamApprovals ? [teamApprovals] : []),
       ...(access.payroll ? [payroll] : []), ...(hasRole(user, "finance") ? [claimsReview] : []), ...(access.payroll || hasRole(user, "manager") ? [jobChanges] : [])];
  const hrHome = hrNav[0]?.href ?? "/systems";
  const roleLabel = rolesOf(user).filter(role => role !== "interviewer").map(role => roleLabels[role] ?? role).join(" · ");
  // Employees on probation see it under their role, with the end date.
  const [probation, setProbation] = useState<{ probationEnd: string; extended: boolean } | null>(null);
  useEffect(() => {
    if (!linked) return;
    let active = true;
    fetch("/api/probation-records/mine", { cache: "no-store" })
      .then(response => (response.ok ? response.json() : null))
      .then(value => { if (active) setProbation(value && typeof value.probationEnd === "string" ? value : null); })
      .catch(() => undefined);
    return () => { active = false; };
  }, [linked]);
  // Prototype button ripple (hv.js): a `.ripple` span grows from the pointer on `.hv .btn` and is removed after 650ms.
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    function onDown(event: PointerEvent) {
      if (reduce.matches || !(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLElement>(".hv .btn");
      if (!button) return;
      const rect = button.getBoundingClientRect(), size = Math.max(rect.width, rect.height), ripple = document.createElement("span");
      ripple.className = "ripple";
      ripple.setAttribute("aria-hidden", "true");
      ripple.style.cssText = `width:${size}px;height:${size}px;left:${event.clientX - rect.left - size / 2}px;top:${event.clientY - rect.top - size / 2}px`;
      button.appendChild(ripple);
      window.setTimeout(() => ripple.remove(), 650);
    }
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);
  const rmsNav = access.rmsStaff ? rms : rms.filter(item => item.href === "/RMS/feedback");
  const nav = module === "RMS" && access.rms ? rmsNav : hrNav;
  const canRms = access.rms;
  // The API refuses the data anyway; this keeps people from landing on admin screens that can only show errors.
  const path = pathname.toLowerCase();
  const adminOnly = ["/hrms/admin/organizationsetup/roles-permissions", "/hrms/admin/organizationsetup/user-access"].some(p => path.startsWith(p));
  const blocked = adminOnly && !access.accountAdmin ? "administrators"
    : path.startsWith("/hrms/admin") && !access.hrAdmin ? "HR and administrators"
    : path.startsWith("/hrms/payroll") && !access.payroll ? "payroll and finance"
    : (path.startsWith("/hrms/employee") || path.startsWith("/hrms/reviews")) && !linked && !access.hrAdmin ? "employees"
    : path.startsWith("/rms") && (!access.rms || (!path.startsWith("/rms/feedback") && !access.rmsStaff)) ? "the recruiting team"
    : "";
  const all = [...(canRms ? rmsNav : []), ...hrNav];
  const matches = search.trim() ? all.filter(item => item.label.toLowerCase().includes(search.trim().toLowerCase())) : [];
  const initials = initialsOf(name);
  const activeItem = nav.filter(item => { const target = (item.prefix || item.href).toLowerCase(); const current = pathname.toLowerCase(); return current === target || current.startsWith(`${target}/`); }).sort((a,b) => (b.prefix || b.href).length - (a.prefix || a.href).length)[0];
  const active = (item: Nav) => item === activeItem;
  return <div className={`hirava-workspace ${compact ? "is-compact" : ""}`} data-workspace={module.toLowerCase()} onKeyDown={event => { if (event.key === "Escape") { setOpen(false); setSearch(""); } }}>
    <a className="workspace-skip" href="#workspace-content">Skip to content</a>
    {open && <button aria-label="Close navigation" className="workspace-scrim" onClick={() => setOpen(false)} />}
    <aside id="workspace-navigation" className={`workspace-sidebar ${open ? "is-open" : ""}`}>
      <div className="workspace-brand"><Link href={nav[0]?.href ?? rmsNav[0]?.href ?? hrHome} aria-label="Hirava home"><Image className="workspace-brand-logo" src="/brand/hirava-reference.png" alt="" width={51} height={30} preload /><strong>Hirava</strong></Link><button className="workspace-mobile-close" onClick={() => setOpen(false)} aria-label="Close navigation"><X size={19} /></button></div>
      <div className="workspace-switch" aria-label="Switch workspace">{canRms && rmsNav[0] && <Link href={rmsNav[0].href} aria-current={module === "RMS" ? "page" : undefined}>RMS</Link>}<Link href={hrHome} aria-current={module === "HRMS" ? "page" : undefined}>HRMS</Link></div>
      <p className="workspace-nav-label">{nav === rmsNav ? "RECRUITMENT" : access.hrAdmin ? "PEOPLE & ORGANIZATION" : "MY WORKSPACE"}</p>
      <nav aria-label={`${module} navigation`}>{nav.map(item => <Link key={item.href} href={item.href} title={item.label} aria-current={active(item) ? "page" : undefined} onClick={() => setOpen(false)}><item.icon size={19} strokeWidth={1.7} /><span>{item.label}</span>{active(item) && <span className="workspace-active-dot" />}</Link>)}</nav>
      <div className="workspace-sidebar-bottom"><div className="workspace-helper"><Layers size={17} /><div><strong>{nav === rmsNav ? "Recruitment operations" : "People operations"}</strong><p>{nav === rmsNav ? "Review work that needs your attention." : "Your people, policies and workflows."}</p><Link href={nav === rmsNav ? (access.rmsStaff ? "/RMS/operations" : rmsNav[0]?.href ?? hrHome) : hrHome}>Open workspace <ArrowUpRight size={13} /></Link></div></div><div className="workspace-profile"><span className="workspace-avatar">{initials}</span><div><strong>{name}</strong><span>{roleLabel || "Signed in"}</span>{probation && <Link href="/HRMS/Employee/my-probation" className="workspace-probation" title={`See your probation reviews · ends ${probation.probationEnd}`}>{probation.extended ? "Extended probation" : "On probation"}</Link>}</div><a href="/auth/logout" aria-label="Sign out" title="Sign out"><LogOut size={17} /></a></div></div>
    </aside>
    <div className="workspace-body"><header className="workspace-topbar"><button className="workspace-desktop-toggle" onClick={() => setCompact(!compact)} aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}><PanelLeftClose size={19} /></button><button className="workspace-mobile-toggle" onClick={() => setOpen(true)} aria-label="Open navigation" aria-controls="workspace-navigation" aria-expanded={open}><Menu size={21} /></button><div className="workspace-search"><Search size={17} /><input aria-label="Find a workspace page" placeholder="Find a page…" value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => { if (e.key === "Escape") setSearch(""); }} />{search && <button onClick={() => setSearch("")} aria-label="Clear search"><X size={15} /></button>}{search && <div className="workspace-search-results">{matches.length ? matches.map(item => <Link key={item.href} href={item.href} onClick={() => { setSearch(""); setOpen(false); }}><item.icon size={16} />{item.label}<ChevronRight size={15} /></Link>) : <p>No pages match “{search}”.</p>}</div>}</div><div className="workspace-topbar-end"><div className="workspace-header-tools"><HeaderClient loginHref="/auth/login" profile={{initials, displayName:name, showAdminItems:access.hrAdmin}} /></div></div></header>
      <main id="workspace-content" className="workspace-canvas">{blocked
        ? <section data-ui="surface" role="alert" className="mx-auto mt-10 max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <ShieldCheck className="mx-auto text-slate-300" size={36} />
            <h1 className="mt-3 text-lg font-semibold text-slate-900">You don’t have access to this page</h1>
            <p className="mt-1 text-sm text-slate-500">{blocked === "employees" ? "Your login is not linked to an employee record, so personal pages such as leave, payslips and your profile are not available. Ask HR to link it." : `It is for ${blocked}. Ask your administrator if you need it.`}</p>
            <Link href={module === "RMS" && access.rms && rmsNav[0] ? rmsNav[0].href : hrHome} className="mt-5 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Go to my workspace</Link>
          </section>
        : children}</main>
    </div>
  </div>;
}
