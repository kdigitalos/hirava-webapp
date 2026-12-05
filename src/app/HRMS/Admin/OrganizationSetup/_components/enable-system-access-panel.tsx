"use client";

// Login provisioning panel in the prototype language (card + ch, one-row `form` with `f` fields, `info` notes).

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { toast } from "@/lib/toast";
import { HvIcon } from "@/features/hv/HvIcon";
import { kit } from "@/features/hr-operations/hv-kit";

type PendingEmployee = {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string | null;
};

const APP_ROLES = ["EMPLOYEE", "MANAGER", "HR", "ADMIN"] as const;
type AppRoleOption = (typeof APP_ROLES)[number];

type ProvisionApiJson = {
  success?: boolean;
  error?: string;
  message?: string;
  code?: string;
};

/** HR-first login provisioning (Auth0 + Prisma User + Employee.userId), embedded in Roles & Permissions. */
export function EnableSystemAccessPanel({ databaseConfigured }: { databaseConfigured: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState<PendingEmployee[]>([]);
  const [loading, setLoading] = useState(false);
  const [employeeId, setEmployeeId] = useState("");
  const [role, setRole] = useState<AppRoleOption>("EMPLOYEE");
  const [submitting, setSubmitting] = useState(false);

  const loadPending = useCallback(async () => {
    if (!databaseConfigured) return;
    setLoading(true);
    try {
      const res = await fetch("/api/admin/employees-pending-access", { credentials: "include", cache: "no-store" });
      if (!res.ok) {
        throw new Error(res.status === 403 ? "You do not have permission." : "Could not load employees.");
      }
      const data: unknown = await res.json();
      const rows = Array.isArray(data) ? data : [];
      setPending(
        rows.filter(
          (r): r is PendingEmployee =>
            typeof r === "object" &&
            r !== null &&
            "id" in r &&
            typeof (r as PendingEmployee).id === "string" &&
            typeof (r as PendingEmployee).employeeCode === "string",
        ),
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Load failed.");
      setPending([]);
    } finally {
      setLoading(false);
    }
  }, [databaseConfigured]);

  useEffect(() => {
    void loadPending();
  }, [loadPending]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!employeeId) {
      toast.error("Select an employee.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/provision-employee-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ employeeId, role }),
      });
      const rawText = await res.text();
      let data: ProvisionApiJson | null = null;
      if (rawText.trim()) {
        try {
          data = JSON.parse(rawText) as ProvisionApiJson;
        } catch {
          data = null;
        }
      }
      if (!res.ok || data?.success !== true) {
        const serverError = typeof data?.error === "string" ? data.error.trim() : "";
        const emptyBody = rawText.replace(/\s/g, "") === "" || rawText.replace(/\s/g, "") === "{}";
        const fallback409 =
          res.status === 409
            ? "Conflict (409): employee may already be linked, this email may belong to another user/employee, or Auth0 already has this email. Check HR + Auth0, or retry after a dev server restart."
            : `Provisioning failed (${res.status}).`;
        const baseMsg = serverError || (emptyBody ? fallback409 : rawText.trim().slice(0, 280)) || fallback409;
        const withCode = typeof data?.code === "string" && data.code ? `${baseMsg} [${data.code}]` : baseMsg;
        console.error(
          `[RolesPermissions] provision failed status=${res.status} len=${rawText.length} parsed=${JSON.stringify(data)} raw=${JSON.stringify(rawText.slice(0, 800))}`,
        );
        throw new Error(withCode);
      }
      toast.success(data?.message ?? "Access enabled.");
      setEmployeeId("");
      setRole("EMPLOYEE");
      router.refresh();
      await loadPending();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Provisioning failed.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!databaseConfigured) {
    return (
      <div className="info amber">
        <HvIcon name="alert" />
        Database is not configured. Connect a database to enable login provisioning from this page.
      </div>
    );
  }

  return (
    <>
      <section className="card">
        <div className="ch">
          <span className="sq"><HvIcon name="lock" /></span>
          <h3>Enable system access</h3>
          <p style={{ marginTop: 2 }}>
            Choose an employee who already exists in{" "}
            <Link href="/Admin/EmployeeManagement" className="more">
              Employee Management
            </Link>{" "}
            but does not yet have a login. This creates their Auth0 account, app user, assigns the application role, links{" "}
            <code className={kit.code}>Employee.userId</code>, and sends a password setup
            email when Auth0 allows it.
          </p>
        </div>

        <form onSubmit={(ev) => void handleSubmit(ev)} className="form" style={{ gridTemplateColumns: "minmax(0,1.4fr) minmax(0,1fr) auto", alignItems: "start" }}>
          <div className="f">
            <label htmlFor="rp-provision-employee">Employee (no login yet)</label>
            <select
              id="rp-provision-employee"
              className="input"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              disabled={submitting || loading}
            >
              <option value="">{loading ? "Loading…" : "— Select employee —"}</option>
              {pending.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.employeeCode} · {p.firstName} {p.lastName}
                  {p.email ? ` · ${p.email}` : ""}
                </option>
              ))}
            </select>
            {!loading && pending.length === 0 ? (
              <span className="hint">
                No unlinked employees with an email on file. Add or update records in Employee Management first.
              </span>
            ) : null}
          </div>

          <div className="f">
            <label htmlFor="rp-provision-role">Application role</label>
            <select
              id="rp-provision-role"
              className="input"
              value={role}
              onChange={(e) => setRole(e.target.value as AppRoleOption)}
              disabled={submitting}
            >
              <option value="EMPLOYEE">Employee</option>
              <option value="MANAGER">Manager</option>
              <option value="HR">HR</option>
              <option value="ADMIN">Admin</option>
            </select>
            <span className="hint">
              Authorization uses the Prisma user role. Auth0 managed roles map for EMPLOYEE / MANAGER / HR; ADMIN uses
              app-level ADMIN with a compatible Auth0 role assignment.
            </span>
          </div>

          <div className="f">
            <label aria-hidden>&nbsp;</label>
            <button type="submit" className="btn primary" disabled={submitting || !employeeId}>
              <HvIcon name="userplus" />
              {submitting ? "Provisioning…" : "Enable login access"}
            </button>
          </div>
        </form>
      </section>

      <div className="info">
        <HvIcon name="alert" />
        <span>
          <b>HR Manager / Team Lead (no directory row):</b> use the
          legacy <code className={kit.code}>/api/admin/create-user</code> flow from your tooling.
          Employee self-service should start from an HR employee record above.
        </span>
      </div>
    </>
  );
}
