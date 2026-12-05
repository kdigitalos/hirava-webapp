"use client";

// Roles & permissions - prototype new screens/ask-me.html language: ph + save action, permission matrix in a
// `card flush` + `tw` table with `.toggle` switches, info note, auto-fit role description cards.
import { useState, type CSSProperties } from "react";
import { toast } from "sonner";

import { HvIcon } from "@/features/hv/HvIcon";

import s from "../_components/ask-me.module.css";

/** Keeps the module column visible while the wide matrix scrolls sideways. */
const STICKY: CSSProperties = { position: "sticky", left: 0, zIndex: 1, textAlign: "left" };

type PermKey = "view" | "create" | "edit" | "delete" | "approve";
type RoleKey =
  | "GLOBAL"
  | "PAYROLL"
  | "ATTENDANCE"
  | "HELPDESK"
  | "ORG_SETUP"
  | "DEPT";

const PERM_LIST: { key: PermKey; label: string }[] = [
  { key: "view", label: "View" },
  { key: "create", label: "Create" },
  { key: "edit", label: "Edit" },
  { key: "delete", label: "Delete" },
  { key: "approve", label: "Approve" },
];

const ROLES: { key: RoleKey; label: string }[] = [
  { key: "GLOBAL", label: "GLOBAL ADMIN" },
  { key: "PAYROLL", label: "PAYROLL ADMIN" },
  { key: "ATTENDANCE", label: "ATTENDANCE ADMIN" },
  { key: "HELPDESK", label: "HELPDESK ADMIN" },
  { key: "ORG_SETUP", label: "ORG SETUP ADMIN" },
  { key: "DEPT", label: "DEPARTMENT ADMIN" },
];

type ModuleKey =
  | "dashboard"
  | "employee-management"
  | "attendance-time"
  | "leave-management"
  | "payroll"
  | "performance"
  | "helpdesk"
  | "reports-analytics"
  | "organization-settings";

const MODULES: { key: ModuleKey; label: string }[] = [
  { key: "dashboard", label: "Dashboard" },
  { key: "employee-management", label: "Employee Management" },
  { key: "attendance-time", label: "Attendance & Time" },
  { key: "leave-management", label: "Leave Management" },
  { key: "payroll", label: "Payroll" },
  { key: "performance", label: "Performance" },
  { key: "helpdesk", label: "Helpdesk" },
  { key: "reports-analytics", label: "Reports & Analytics" },
  { key: "organization-settings", label: "Organization Settings" },
];

type PermissionMatrix = Record<ModuleKey, Record<RoleKey, Record<PermKey, boolean>>>;

function makeRolePerms(perms: Partial<Record<PermKey, boolean>>): Record<PermKey, boolean> {
  return {
    view: perms.view ?? false,
    create: perms.create ?? false,
    edit: perms.edit ?? false,
    delete: perms.delete ?? false,
    approve: perms.approve ?? false,
  };
}

const ALL_OFF = makeRolePerms({});
const ALL_ON: Record<PermKey, boolean> = {
  view: true,
  create: true,
  edit: true,
  delete: true,
  approve: true,
};
const VIEW_ONLY = makeRolePerms({ view: true });

const VIEW_EDIT = makeRolePerms({ view: true, edit: true });
const VIEW_APPROVE = makeRolePerms({ view: true, approve: true });

const INITIAL_MATRIX: PermissionMatrix = {
  dashboard: {
    GLOBAL: ALL_ON,
    PAYROLL: VIEW_ONLY,
    ATTENDANCE: ALL_OFF,
    HELPDESK: VIEW_ONLY,
    ORG_SETUP: ALL_OFF,
    DEPT: VIEW_ONLY,
  },
  "employee-management": {
    GLOBAL: ALL_ON,
    PAYROLL: ALL_OFF,
    ATTENDANCE: ALL_OFF,
    HELPDESK: ALL_OFF,
    ORG_SETUP: ALL_OFF,
    DEPT: VIEW_EDIT,
  },
  "attendance-time": {
    GLOBAL: ALL_ON,
    PAYROLL: ALL_OFF,
    ATTENDANCE: ALL_OFF,
    HELPDESK: ALL_OFF,
    ORG_SETUP: ALL_OFF,
    DEPT: VIEW_ONLY,
  },
  "leave-management": {
    GLOBAL: ALL_ON,
    PAYROLL: ALL_OFF,
    ATTENDANCE: ALL_OFF,
    HELPDESK: ALL_OFF,
    ORG_SETUP: ALL_OFF,
    DEPT: VIEW_APPROVE,
  },
  payroll: {
    GLOBAL: ALL_ON,
    PAYROLL: ALL_ON,
    ATTENDANCE: ALL_OFF,
    HELPDESK: ALL_OFF,
    ORG_SETUP: ALL_OFF,
    DEPT: ALL_OFF,
  },
  performance: {
    GLOBAL: ALL_ON,
    PAYROLL: ALL_OFF,
    ATTENDANCE: ALL_OFF,
    HELPDESK: ALL_OFF,
    ORG_SETUP: ALL_OFF,
    DEPT: ALL_OFF,
  },
  helpdesk: {
    GLOBAL: ALL_ON,
    PAYROLL: ALL_OFF,
    ATTENDANCE: ALL_OFF,
    HELPDESK: ALL_ON,
    ORG_SETUP: ALL_OFF,
    DEPT: ALL_OFF,
  },
  "reports-analytics": {
    GLOBAL: ALL_ON,
    PAYROLL: ALL_OFF,
    ATTENDANCE: ALL_OFF,
    HELPDESK: ALL_OFF,
    ORG_SETUP: ALL_OFF,
    DEPT: ALL_OFF,
  },
  "organization-settings": {
    GLOBAL: ALL_ON,
    PAYROLL: ALL_OFF,
    ATTENDANCE: ALL_OFF,
    HELPDESK: ALL_OFF,
    ORG_SETUP: ALL_OFF,
    DEPT: ALL_OFF,
  },
};

const ROLE_DESCRIPTIONS: { title: string; body: string }[] = [
  {
    title: "Global Admin",
    body: "Complete access to all HRMS modules and settings. Can manage users, permissions, and system configuration.",
  },
  {
    title: "Helpdesk Admin",
    body: "Full access to Helpdesk module. Can create, assign, escalate, and resolve tickets. Manage categories and agents.",
  },
  {
    title: "Payroll Admin",
    body: "Manage payroll processing, salary structures, deductions, and reimbursements. Can approve payroll-related tickets.",
  },
  {
    title: "Attendance Admin",
    body: "Manage attendance records, shifts, and time tracking. Can approve attendance-related requests.",
  },
  {
    title: "Department Admin",
    body: "Limited access to view and manage employees within their department only. Can approve leave requests.",
  },
  {
    title: "Org Setup Admin",
    body: "Manage organizational structure, departments, locations, and company-wide settings.",
  },
];

function Toggle({
  on,
  onChange,
  disabled,
  ariaLabel,
}: {
  on: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={on ? "toggle on" : "toggle"}
      style={disabled ? { opacity: 0.6, cursor: "not-allowed" } : undefined}
    />
  );
}

export default function AskMeRolesPermissionsPage() {
  const [matrix, setMatrix] = useState<PermissionMatrix>(INITIAL_MATRIX);

  function setPermission(
    moduleKey: ModuleKey,
    role: RoleKey,
    perm: PermKey,
    value: boolean,
  ) {
    setMatrix((prev) => ({
      ...prev,
      [moduleKey]: {
        ...prev[moduleKey],
        [role]: {
          ...prev[moduleKey][role],
          [perm]: value,
        },
      },
    }));
  }

  function handleSave() {
    toast.success("Permissions saved");
  }

  return (
    <>
      <div className="ph">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span className="sq"><HvIcon name="shield" /></span>
          <div>
            <h1>Roles &amp; Permissions</h1>
            <p style={{ marginTop: 2 }}>Configure access control for HRMS modules</p>
          </div>
        </div>
        <div className="actions">
          <button type="button" className="btn primary" onClick={handleSave}>
            <HvIcon name="check" />Save Changes
          </button>
        </div>
      </div>

      <section className="card flush">
        <div className="ch">
          <h3>Permission Matrix</h3>
          <p>Enable or disable permissions for each role across different modules</p>
        </div>

        <div className="tw" style={{ marginTop: 14 }}>
          <table>
            <thead>
              <tr>
                <th style={{ ...STICKY, minWidth: 180, background: "var(--head)" }}>Module</th>
                {ROLES.map((role) => (
                  <th
                    key={role.key}
                    colSpan={PERM_LIST.length}
                    className={s.center}
                    style={{ borderLeft: "1px solid var(--line)", color: "var(--purple)" }}
                  >
                    {role.label}
                  </th>
                ))}
              </tr>
              <tr>
                <th style={{ ...STICKY, minWidth: 180, background: "var(--head)" }}>Permissions</th>
                {ROLES.map((role) =>
                  PERM_LIST.map((p, i) => (
                    <th
                      key={`${role.key}-${p.key}`}
                      className={s.center}
                      style={i === 0 ? { borderLeft: "1px solid var(--line)" } : undefined}
                    >
                      {p.label}
                    </th>
                  )),
                )}
              </tr>
            </thead>
            <tbody>
              {MODULES.map((mod) => (
                <tr key={mod.key}>
                  <th scope="row" style={{ ...STICKY, minWidth: 180, background: "#fff", textAlign: "left", fontWeight: 600 }}>
                    {mod.label}
                  </th>
                  {ROLES.map((role) =>
                    PERM_LIST.map((p, i) => {
                      const cellOn = matrix[mod.key][role.key][p.key];
                      const isGlobal = role.key === "GLOBAL";
                      return (
                        <td
                          key={`${mod.key}-${role.key}-${p.key}`}
                          className={s.center}
                          style={i === 0 ? { borderLeft: "1px solid var(--line)" } : undefined}
                        >
                          <div style={{ display: "flex", justifyContent: "center" }}>
                            <Toggle
                              on={cellOn}
                              disabled={isGlobal}
                              onChange={(next) => setPermission(mod.key, role.key, p.key, next)}
                              ariaLabel={`${role.label} – ${p.label} – ${mod.label}`}
                            />
                          </div>
                        </td>
                      );
                    }),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="info">
        <HvIcon name="lock" />
        <span>
          <b>Note:</b>{" "}
          Global Admin role has full access to all modules and cannot be modified. Changes to other
          roles will take effect immediately after saving.
        </span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 14 }}>
        {ROLE_DESCRIPTIONS.map((r) => (
          <div key={r.title} className="card" style={{ padding: 18 }}>
            <div className="ch" style={{ marginBottom: 8 }}>
              <span className="sq"><HvIcon name="shield" /></span>
              <h3>{r.title}</h3>
            </div>
            <p style={{ fontSize: 12.5, color: "var(--ink-2)", lineHeight: 1.6 }}>{r.body}</p>
          </div>
        ))}
      </div>
    </>
  );
}
