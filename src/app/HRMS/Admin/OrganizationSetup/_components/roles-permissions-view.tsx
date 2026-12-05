"use client";

// User Roles & Permissions in the prototype language: ph header, KPI strip, account-access info card,
// templates table with act buttons (new screens/account-access.html), permission matrix with toggles,
// and the "New custom role" pop-up as an HvDialog modal.

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "@/lib/toast";

import Link from "next/link";
import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp } from "@/features/hv/primitives";
import { Empty, HvDialog, kit } from "@/features/hr-operations/hv-kit";
import { useAccountNavigation } from "@/features/auth/AccountNavigationContext";
import type {
  CrudPermission,
  PermissionModule,
  Role,
  RolesStats,
} from "./mock-data";
import css from "./roles-permissions.module.css";

type PermissionKey = keyof CrudPermission;

export function RolesPermissionsView({
  stats,
  modules,
  roles: rolesProp,
  guidelines,
  persistToApi = false,
}: {
  stats: RolesStats;
  modules: PermissionModule[];
  roles: Role[];
  guidelines: string[];
  persistToApi?: boolean;
}) {
  const router = useRouter();
  const accountAccess = useAccountNavigation();
  const [roles, setRoles] = useState<Role[]>(rolesProp);
  const [selectedId, setSelectedId] = useState<string>(rolesProp[0]?.id ?? "");
  const [search, setSearch] = useState("");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    setRoles(rolesProp);
    setSelectedId((sid) => (rolesProp.some((r) => r.id === sid) ? sid : (rolesProp[0]?.id ?? "")));
  }, [rolesProp]);

  const selected = roles.find((r) => r.id === selectedId) ?? roles[0];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return roles;
    return roles.filter(
      (r) => r.name.toLowerCase().includes(q) || r.description.toLowerCase().includes(q),
    );
  }, [search, roles]);

  async function persistRolePermissions(roleId: string, permissions: Role["permissions"]) {
    const res = await fetch(`/api/organization/roles/${roleId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ permissions }),
    });
    if (!res.ok) {
      setSaveError("Could not save permission changes. Reloading…");
      router.refresh();
      return;
    }
    setSaveError(null);
    toast.success("Permission template saved. Account access is unchanged.");
  }

  function togglePermission(roleId: string, moduleKey: string, action: PermissionKey) {
    if (!persistToApi) return;
    setSaveError(null);
    setRoles((prev) => {
      const next = prev.map((r) =>
        r.id !== roleId
          ? r
          : {
              ...r,
              permissions: {
                ...r.permissions,
                [moduleKey]: {
                  ...r.permissions[moduleKey]!,
                  [action]: !r.permissions[moduleKey]?.[action],
                },
              },
            },
      );
      const updated = next.find((r) => r.id === roleId);
      if (updated) {
        queueMicrotask(() => void persistRolePermissions(roleId, updated.permissions));
      }
      return next;
    });
  }

  async function handleCreateRole(e: React.FormEvent) {
    e.preventDefault();
    setCreateError(null);
    if (!newName.trim() || !newDescription.trim()) {
      setCreateError("Name and description are required.");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/organization/roles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim(), description: newDescription.trim() }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Create failed");
      }
      setNewName("");
      setNewDescription("");
      setShowCreate(false);
      toast.success("Permission template created");
      router.refresh();
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : "Create failed");
    } finally {
      setCreating(false);
    }
  }

  async function handleDeleteRole(id: string, name: string) {
    if (!globalThis.confirm(`Delete role "${name}"? This cannot be undone.`)) return;
    const res = await fetch(`/api/organization/roles/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      globalThis.alert(data?.error ?? "Delete failed");
      return;
    }
    if (selectedId === id) {
      setSelectedId("");
    }
    toast.success("Permission template deleted");
    router.refresh();
  }

  const kpis = [
    { label: "Total Roles", icon: "shield", tone: "", value: stats.totalRoles },
    { label: "Custom Roles", icon: "check", tone: "ic-green", value: stats.customRoles },
    { label: "Total Users", icon: "users", tone: "ic-blue", value: stats.totalUsers },
    { label: "Modules", icon: "grid", tone: "ic-amber", value: stats.modules },
  ];
  const closeCreate = () => {
    setShowCreate(false);
    setCreateError(null);
  };

  return (
    <>
      <div className="ph">
        <div>
          <span className="crumb"><Link href="/Admin/OrganizationSetup/dashboard">Organization Setup</Link> / <b>User Roles &amp; Permissions</b></span>
          <h1>User Roles &amp; Permissions</h1>
          <p>Enable employee login access, configure custom roles, and edit the permission matrix</p>
        </div>
      </div>

      <div className="kpis">
        {kpis.map((k) => (
          <div key={k.label} className="card kpi lift">
            <div className="k-top"><span className={`k-ico ${k.tone}`.trim()}><HvIcon name={k.icon} /></span>{k.label}</div>
            <div className="k-val"><CountUp value={k.value} /></div>
          </div>
        ))}
      </div>

      {!persistToApi ? (
        <div className="info amber"><HvIcon name="alert" />Permission templates could not be loaded. Changes cannot be saved; refresh to try again.</div>
      ) : null}

      {saveError ? <div role="alert" className="info red"><HvIcon name="alert" />{saveError}</div> : null}

      <section className={`card ${css.access}`}>
        <span className="sq"><HvIcon name="lock" /></span>
        <div className={css.accessText}>
          <h3>User access &amp; login provisioning</h3>
          <p>
            Assign application roles and invite people through Account Access. The permission templates below are
            saved reference configuration; editing them does not change anyone&apos;s application access.
          </p>
        </div>
        {accountAccess && <Link href="/HRMS/Admin/OrganizationSetup/user-access" className="btn primary">Open Account Access to invite people and manage login access</Link>}
      </section>

      {/* Permission templates (account-access.html: table with act buttons) */}
      <section className="card flush">
        <div className="ch"><h3>Permission templates</h3></div>
        <div className="toolbar">
          <div className="in-ico" style={{ flex: "1 1 260px", minWidth: 220 }}>
            <HvIcon name="search" />
            <input
              className="input"
              style={{ width: "100%" }}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search roles....."
              aria-label="Search roles"
            />
          </div>
          <button
            type="button"
            className="btn primary"
            disabled={!persistToApi}
            onClick={() => persistToApi && setShowCreate((v) => !v)}
            aria-label="Add role"
            title="Add role"
          >
            <HvIcon name="plus" />
          </button>
        </div>
        <div className="tw">
          <table>
            <thead>
              <tr><th>Role</th><th>Users</th><th>Type</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {filtered.map((role) => (
                <RoleRow
                  key={role.id}
                  role={role}
                  active={selected?.id === role.id}
                  persistToApi={persistToApi}
                  onSelect={() => setSelectedId(role.id)}
                  onDelete={
                    persistToApi && !role.isSystem
                      ? () => void handleDeleteRole(role.id, role.name)
                      : undefined
                  }
                />
              ))}
            </tbody>
          </table>
          {filtered.length === 0 ? (
            <div style={{ padding: "14px 20px 20px" }}><Empty icon="search">No roles match &quot;{search}&quot;.</Empty></div>
          ) : null}
        </div>
      </section>

      {/* Role detail + permission matrix */}
      {selected ? (
        <>
          <section className="card flush">
            <div className="ch">
              <span className="sq"><HvIcon name="shield" /></span>
              <div style={{ minWidth: 0, flex: "1 1 240px" }}>
                <h3>{selected.name}</h3>
                <p className={css.desc}>{selected.description}</p>
              </div>
              <div className="r">
                <span className="chip">{selected.userCount} Users Assigned</span>
                {selected.isSystem ? <span className="chip grey">System Role</span> : null}
              </div>
            </div>
            <div className="toolbar" style={{ paddingTop: 0 }}>
              <b style={{ fontSize: 13 }}>Module Permissions</b>
              <span className={kit.right} />
              <LegendSwitch enabled label="Enabled" />
              <LegendSwitch enabled={false} label="Disabled" />
            </div>
            <div className="tw">
              <table className={css.matrix}>
                <thead>
                  <tr>
                    <th>Module</th>
                    <th>Create</th>
                    <th>Read</th>
                    <th>Update</th>
                    <th>Delete</th>
                  </tr>
                </thead>
                <tbody>
                  {modules.map((mod) => {
                    const perms = selected.permissions[mod.key] ?? {
                      create: false, read: false, update: false, delete: false,
                    };
                    return (
                      <tr key={mod.key}>
                        <td>
                          <div className={css.mod}>
                            <b>{mod.name}</b>
                            <small>{mod.subtitle}</small>
                          </div>
                        </td>
                        {(["create", "read", "update", "delete"] as PermissionKey[]).map((action) => (
                          <td key={action}>
                            <PermissionToggle
                              on={perms[action]}
                              disabled={!persistToApi}
                              onToggle={() => togglePermission(selected.id, mod.key, action)}
                              label={`${mod.name} ${action}`}
                            />
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Permission Guidelines */}
          <div className="info amber">
            <HvIcon name="alert" />
            <div>
              <b>Permission Guidelines</b>
              <ul className={css.guide}>
                {guidelines.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </>
      ) : null}

      {showCreate && persistToApi ? (
        <HvDialog
          page="organization"
          icon="shield"
          title="New custom role"
          titleId="rp-create-title"
          onClose={closeCreate}
          onSubmit={(e) => void handleCreateRole(e)}
          footer={
            <>
              <button type="button" className="btn" onClick={closeCreate}>
                Cancel
              </button>
              <button type="submit" className="btn primary" disabled={creating}>
                {creating ? "Creating…" : "Create role"}
              </button>
            </>
          }
        >
          <div className="form">
            <div className="f full">
              <label htmlFor="rp-new-name">Role name</label>
              <input id="rp-new-name" className="input" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Role name" autoFocus />
            </div>
            <div className="f full">
              <label htmlFor="rp-new-desc">Short description</label>
              <textarea id="rp-new-desc" value={newDescription} onChange={(e) => setNewDescription(e.target.value)} placeholder="Short description" rows={2} />
            </div>
            {createError ? <div className="f full"><div role="alert" className="info red"><HvIcon name="alert" />{createError}</div></div> : null}
          </div>
        </HvDialog>
      ) : null}
    </>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function RoleRow({
  role,
  active,
  onSelect,
  onDelete,
  persistToApi,
}: {
  role: Role;
  active: boolean;
  onSelect: () => void;
  onDelete?: () => void;
  persistToApi: boolean;
}) {
  return (
    <tr className={active ? css.active : undefined} aria-selected={active}>
      <td className={css.roleCell}>
        <button type="button" onClick={onSelect} className={css.select}>
          <span className="sq"><HvIcon name="shield" /></span>
          <span className={css.mod}>
            <b>{role.name}</b>
            <small>{role.description}</small>
          </span>
        </button>
      </td>
      <td><span className={css.users}><HvIcon name="users" />{role.userCount} {role.userCount === 1 ? "User" : "users"}</span></td>
      <td>{role.isDefault ? <span className="chip grey">Default</span> : <span className={kit.muted}>—</span>}</td>
      <td>
        <div className="act">
          <button
            type="button"
            className="btn sm"
            disabled={!persistToApi}
            title={!persistToApi ? "Connect a database to edit roles" : undefined}
          >
            <HvIcon name="edit" />
            Edit
          </button>
          {onDelete ? (
            <button type="button" className="btn sm no" onClick={onDelete} aria-label={`Delete ${role.name}`}>
              <HvIcon name="trash" />
            </button>
          ) : null}
        </div>
      </td>
    </tr>
  );
}

function PermissionToggle({
  on,
  onToggle,
  label,
  disabled,
}: {
  on: boolean;
  onToggle: () => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={onToggle}
      className={`toggle${on ? " on" : ""} ${css.switch}`}
    />
  );
}

function LegendSwitch({ enabled, label }: { enabled: boolean; label: string }) {
  return (
    <span className={css.legend}>
      <span className={`toggle${enabled ? " on" : ""} ${css.mini}`} aria-hidden />
      {label}
    </span>
  );
}
