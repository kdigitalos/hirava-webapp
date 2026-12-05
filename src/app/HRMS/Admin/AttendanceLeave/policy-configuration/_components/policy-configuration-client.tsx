"use client";

// Policy configuration. No prototype page of its own: styled in the language of new screens/attendance.html
// (ph, kpis, pill tabs, mini stats, modal). Data, API calls and the add/edit/delete flows are unchanged.
import { useCallback, useEffect, useId, useState } from "react";
import { toast } from "@/lib/toast";

import type { AttendancePolicyCategory, AttendancePolicyStatus } from "@/generated/prisma/enums";
import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp, useGrow } from "@/features/hv/primitives";
import { Empty, HvDialog, HvTabs, kit } from "@/features/hr-operations/hv-kit";
import pc from "./policy-configuration.module.css";

type AttendancePolicyRow = {
  id: string;
  category: AttendancePolicyCategory;
  name: string;
  status: "ACTIVE" | "INACTIVE";
  sortOrder: number;
  config: unknown;
  detail: string;
};

type AttendancePolicyStatsResponse = {
  kpi: {
    presentToday: string;
    onLeave: number;
    lateArrivals: number;
    pendingRequests: number;
  };
  leaveSidebar: { activeCount: number; inactiveCount: number; totalEntitlementDays: number };
  shiftSidebar: { dayPct: number; eveningPct: number; nightPct: number };
  entitlementSidebar: {
    activeEmployees: number;
    totalLeaveDays: number;
    leaveDaysUsed: number;
  };
};

type Tab = "LEAVE_TYPE" | "SHIFT" | "ENTITLEMENT";

const TAB_INDEX: { key: Tab; label: string }[] = [
  { key: "LEAVE_TYPE", label: "Leave Types" },
  { key: "SHIFT", label: "Shift Management" },
  { key: "ENTITLEMENT", label: "Entitlements" },
];

export function PolicyConfigurationClient() {
  const [tab, setTab] = useState<Tab>("LEAVE_TYPE");
  const [stats, setStats] = useState<AttendancePolicyStatsResponse | null>(null);
  const [rows, setRows] = useState<AttendancePolicyRow[]>([]);
  const [loadPol, setLoadPol] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    try {
      const res = await fetch("/api/attendance-policy-stats", { cache: "no-store", credentials: "include" });
      if (!res.ok) return;
      setStats((await res.json()) as AttendancePolicyStatsResponse);
    } catch {
      setStats(null);
    }
  }, []);

  const loadPolicies = useCallback(async () => {
    setLoadPol(true);
    try {
      const res = await fetch(`/api/attendance-policies?category=${tab}`, {
        cache: "no-store",
        credentials: "include",
      });
      if (!res.ok) {
        setRows([]);
        return;
      }
      setRows((await res.json()) as AttendancePolicyRow[]);
    } catch {
      setRows([]);
    } finally {
      setLoadPol(false);
    }
  }, [tab]);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  useEffect(() => {
    void loadPolicies();
  }, [loadPolicies]);

  const currentRow = editId ? rows.find((r) => r.id === editId) : null;

  return (
    <div className="hv" data-page="attendance">
      <div className="ph">
        <div>
          <h1>Policy Configuration</h1>
          <p>
            Configure leave types, shift schedules, and entitlement rules to ensure consistent and compliant
            attendance management.
          </p>
        </div>
        <div className="actions">
          <button
            type="button"
            onClick={() => {
              setEditId(null);
              setAddOpen(true);
            }}
            className="btn primary"
          >
            <HvIcon name="plus" />
            ADD New Policy
          </button>
        </div>
      </div>

      <div className="kpis">
        {stats ? (
          <>
            <StatCard label="Present Today" value={stats.kpi.presentToday} icon="check" tone="ic-green" />
            <StatCard label="On Leave" value={String(stats.kpi.onLeave)} icon="cal" tone="ic-blue" />
            <StatCard label="Late Arrivals" value={String(stats.kpi.lateArrivals)} icon="clock" tone="ic-amber" />
            <StatCard label="Pending Requests" value={String(stats.kpi.pendingRequests)} icon="inbox" tone="" />
          </>
        ) : (
          [1, 2, 3, 4].map((i) => <StatCard key={i} label="—" value="—" icon="clock" tone="" />)
        )}
      </div>

      <section className="card">
        <div className="ch">
          <HvTabs
            label="Policy categories"
            items={TAB_INDEX.map((t) => [t.key, t.label] as const)}
            value={tab}
            onChange={setTab}
          />
        </div>

        {tab === "LEAVE_TYPE" && stats ? (
          <div className={`mini ${pc.mini}`} aria-label="Quick Stats">
            <QuickRow label="Active Leave Types" value={stats.leaveSidebar.activeCount} />
            <QuickRow label="In Active Leave Types" value={stats.leaveSidebar.inactiveCount} />
            <QuickRow label="Total Entitlement days" value={stats.leaveSidebar.totalEntitlementDays} />
          </div>
        ) : null}

        {tab === "SHIFT" && stats ? (
          <div className={`mini ${pc.mini}`} aria-label="Shift Coverage">
            <BarRow label="Day Shifts" pct={stats.shiftSidebar.dayPct} />
            <BarRow label="Evening Shifts" pct={stats.shiftSidebar.eveningPct} />
            <BarRow label="Night Shifts" pct={stats.shiftSidebar.nightPct} />
          </div>
        ) : null}

        {tab === "ENTITLEMENT" && stats ? (
          <div className={`mini ${pc.mini}`} aria-label="Employee Entitlements">
            <QuickRow label="Active Employees" value={stats.entitlementSidebar.activeEmployees} />
            <QuickRow label="Total Leave Days" value={stats.entitlementSidebar.totalLeaveDays} />
            <QuickRow label="Leave Days Used" value={stats.entitlementSidebar.leaveDaysUsed} />
          </div>
        ) : null}

        {loadPol ? (
          <Empty icon="clock">Loading policies…</Empty>
        ) : rows.length === 0 ? (
          <Empty icon="help">No policies yet. Click &quot;+ ADD New Policy&quot;.</Empty>
        ) : (
          <div className={pc.list}>
            {rows.map((row) => (
              <div key={row.id} className={pc.pol}>
                <span className="sq">
                  <HvIcon name={tab === "SHIFT" ? "clock" : tab === "ENTITLEMENT" ? "users" : "cal"} />
                </span>
                <div className={pc.t}>
                  <b>{row.name}</b>
                  <small>{row.detail}</small>
                </div>
                <span className={`chip dot ${row.status === "ACTIVE" ? "green" : "grey"}`}>
                  {row.status === "ACTIVE" ? "Active" : "Inactive"}
                </span>
                <div className="act">
                  <button
                    type="button"
                    onClick={() => {
                      setEditId(row.id);
                      setAddOpen(true);
                    }}
                    className="ibtn"
                    aria-label={`Edit ${row.name}`}
                    title="Edit"
                  >
                    <HvIcon name="edit" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteId(row.id)}
                    className={`ibtn ${pc.del}`}
                    aria-label={`Delete ${row.name}`}
                    title="Delete"
                  >
                    <HvIcon name="trash" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {addOpen ? (
        <PolicyFormModal
          key={(editId ?? "new") + tab}
          category={tab}
          initial={currentRow}
          isEdit={!!editId}
          onClose={() => {
            setAddOpen(false);
            setEditId(null);
          }}
          onSaved={async () => {
            const wasEdit = Boolean(editId);
            setAddOpen(false);
            setEditId(null);
            await Promise.all([loadPolicies(), loadStats()]);
            toast.success(wasEdit ? "Policy updated" : "Policy created");
          }}
        />
      ) : null}

      {deleteId ? (
        <ConfirmDeleteModal
          onClose={() => setDeleteId(null)}
          onConfirm={async () => {
            const res = await fetch(`/api/attendance-policies/${deleteId}`, {
              method: "DELETE",
              credentials: "include",
            });
            if (!res.ok) {
              toast.error("Delete failed");
              return;
            }
            setDeleteId(null);
            await Promise.all([loadPolicies(), loadStats()]);
            toast.success("Policy deleted");
          }}
        />
      ) : null}

    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: string;
  icon: string;
  tone: string;
}) {
  const n = Number(value);
  return (
    <div className="card kpi lift">
      <div className="k-top">
        <span className={`k-ico ${tone}`}><HvIcon name={icon} /></span>
        {label}
      </div>
      <div className="k-val">{/^\d+$/.test(value.trim()) && Number.isFinite(n) ? <CountUp value={n} /> : value}</div>
    </div>
  );
}

function QuickRow({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <b className={kit.num}><CountUp value={value} decimals={Number.isInteger(value) ? 0 : 1} /></b>
      <small>{label}</small>
    </div>
  );
}

function BarRow({ label, pct }: { label: string; pct: number }) {
  const w = useGrow(pct);
  return (
    <div>
      <div className={pc.barHead}>
        <small>{label}</small>
        <b className={kit.num}>{pct}%</b>
      </div>
      <span className={`track ${pc.track}`}>
        <i style={{ width: `${w}%` }} />
      </span>
    </div>
  );
}

function PolicyFormModal({
  category,
  initial,
  isEdit,
  onClose,
  onSaved,
}: {
  category: Tab;
  initial: AttendancePolicyRow | null | undefined;
  isEdit: boolean;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}) {
  const titleId = useId();
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [status, setStatus] = useState<AttendancePolicyStatus>("ACTIVE");
  const [days, setDays] = useState(0);
  const [carryForward, setCarryForward] = useState(false);
  const [startTime, setStartTime] = useState("9:00 AM");
  const [endTime, setEndTime] = useState("6:00 PM");
  const [breakNotes, setBreakNotes] = useState("+ 1 hr Break");

  useEffect(() => {
    if (isEdit && initial) {
      setName(initial.name);
      setStatus(initial.status);
      const c = initial.config as Record<string, unknown>;
      if (category === "LEAVE_TYPE") {
        setDays(Number(c.days) || 0);
        setCarryForward(!!c.carryForward);
      } else if (category === "SHIFT") {
        setStartTime(String(c.startTime ?? ""));
        setEndTime(String(c.endTime ?? ""));
        setBreakNotes(String(c.breakNotes ?? ""));
      } else {
        setDays(Number(c.days) || 0);
      }
    } else {
      setName("");
      setStatus("ACTIVE");
      setDays(0);
      setCarryForward(false);
      setStartTime("9:00 AM");
      setEndTime("6:00 PM");
      setBreakNotes("+ 1 hr Break");
    }
  }, [isEdit, initial, category]);

  const buildConfig = (): Record<string, unknown> => {
    if (category === "LEAVE_TYPE") {
      return { days, carryForward };
    }
    if (category === "SHIFT") {
      return { startTime, endTime, breakNotes };
    }
    return { days };
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Name is required");
      return;
    }
    setSaving(true);
    try {
      const body: {
        name: string;
        status: AttendancePolicyStatus;
        category: AttendancePolicyCategory;
        config: Record<string, unknown>;
      } = {
        name: name.trim(),
        status,
        category: category as AttendancePolicyCategory,
        config: buildConfig(),
      };
      const url = isEdit && initial ? `/api/attendance-policies/${initial.id}` : "/api/attendance-policies";
      const res = await fetch(url, {
        method: isEdit && initial ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(
          isEdit && initial
            ? { name: body.name, status: body.status, config: body.config }
            : body,
        ),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error || `Error ${res.status}`);
      }
      await onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <HvDialog
      page="attendance"
      titleId={titleId}
      icon={isEdit ? "edit" : "plus"}
      title={isEdit ? "Edit policy" : "Add new policy"}
      sub={<>Category: {category.replace(/_/g, " ")}</>}
      onClose={onClose}
      onSubmit={(e) => void submit(e)}
      footer={<>
        <button
          type="button"
          onClick={onClose}
          className="btn"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="btn primary"
        >
          {saving ? "Saving…" : isEdit ? "Update" : "Create"}
        </button>
      </>}
    >
      <div className="form">
        <label className="f">
          <span className={pc.lbl}>Name</span>
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>
        <label className="f">
          <span className={pc.lbl}>Status</span>
          <select
            className="input"
            value={status}
            onChange={(e) => setStatus(e.target.value as AttendancePolicyStatus)}
          >
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </label>

        {category === "LEAVE_TYPE" ? (
          <>
            <label className="f">
              <span className={pc.lbl}>Days per year</span>
              <input
                className="input"
                type="number"
                min={0}
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
              />
            </label>
            <label className={`f ${kit.checkRow} ${pc.checkEnd}`}>
              <input
                className="chk"
                type="checkbox"
                checked={carryForward}
                onChange={(e) => setCarryForward(e.target.checked)}
              />
              <span>Carry forward allowed</span>
            </label>
          </>
        ) : null}
        {category === "SHIFT" ? (
          <>
            <label className="f">
              <span className={pc.lbl}>Start time</span>
              <input
                className="input"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </label>
            <label className="f">
              <span className={pc.lbl}>End time</span>
              <input
                className="input"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </label>
            <label className="f full">
              <span className={pc.lbl}>Break</span>
              <input
                className="input"
                value={breakNotes}
                onChange={(e) => setBreakNotes(e.target.value)}
                placeholder="e.g. + 1 hr Break"
              />
            </label>
          </>
        ) : null}
        {category === "ENTITLEMENT" ? (
          <label className="f full">
            <span className={pc.lbl}>Days (entitlement)</span>
            <input
              className="input"
              type="number"
              min={0}
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
            />
          </label>
        ) : null}
      </div>
    </HvDialog>
  );
}

function ConfirmDeleteModal({ onClose, onConfirm }: { onClose: () => void; onConfirm: () => void | Promise<void> }) {
  const [loading, setLoading] = useState(false);
  return (
    <HvDialog
      page="attendance"
      narrow
      icon="trash"
      iconTone="red"
      title="Delete this policy?"
      sub="This action cannot be undone."
      label="Delete this policy?"
      onClose={onClose}
      footer={<>
        <button type="button" onClick={onClose} className="btn">
          Cancel
        </button>
        <button
          type="button"
          className="btn no"
          onClick={async () => {
            setLoading(true);
            try {
              await onConfirm();
            } finally {
              setLoading(false);
            }
          }}
          disabled={loading}
        >
          {loading ? "…" : "Delete"}
        </button>
      </>}
    />
  );
}
