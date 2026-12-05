"use client";

// Helpdesk settings - prototype new screens/ask-me.html language: ph, info notes, paired cards (categories /
// escalation rules, department agents / priority SLAs), `.toggle` switches, draft editor as `.modal`.
import { useEffect, useState } from "react";

import { HvDialog, kit } from "@/features/hr-operations/hv-kit";
import { HvIcon } from "@/features/hv/HvIcon";

import { PriorityChip } from "../_components/ask-me-chips";

/* ─── Types ──────────────────────────────────────────────── */
type Priority = "Low" | "Medium" | "High" | "Critical";

type TicketCategory = {
  id: string;
  name: string;
  type: string;
  defaultPriority: Priority;
  slaHours: number;
  autoAssign: boolean;
  defaultAssignee: string;
};

type EscalationRule = {
  id: string;
  category: string;
  priority: string;
  afterHours: number;
  escalateTo: string;
  escalateDept: string;
  notifyManagement: boolean;
};

/* ─── Static data ────────────────────────────────────────── */
const INIT_CATEGORIES: TicketCategory[] = [];
const INIT_ESCALATIONS: EscalationRule[] = [];

const DEPT_AGENTS = ["Select agent."];

/** Prototype chip tone per escalation category. */
const ESCALATION_CAT_BADGE: Record<string, string> = {
  Payroll: "amber",
  It:      "blue",
  Hr:      "",
  Leave:   "green",
};

/* ─── Toggle ─────────────────────────────────────────────── */
function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={checked ? "toggle on" : "toggle"}
    />
  );
}

/* ─── Page ───────────────────────────────────────────────── */
export default function AskMeSettingsPage() {
  const [categories, setCategories]   = useState<TicketCategory[]>(INIT_CATEGORIES);
  const [escalations, setEscalations] = useState<EscalationRule[]>(INIT_ESCALATIONS);
  const [agents, setAgents] = useState<string[]>(DEPT_AGENTS);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<string | null>(null);
  const [adding, setAdding] = useState<"category" | "rule" | null>(null);
  const [draft, setDraft] = useState({name:"",type:"",priority:"Medium" as Priority,hours:"",agent:""});
  function startAdding(kind: "category" | "rule") {
    setDraft({name:"",type:"",priority:"Medium",hours:"",agent:""}); setAdding(kind);
  }
  function addDraft() {
    const hours=Number(draft.hours);
    if(!draft.type.trim() || !Number.isFinite(hours) || hours<=0 || (adding==="category"&&!draft.name.trim()) || (adding==="rule"&&!draft.agent.trim())) {
      setBanner("Enter a category, positive hours, and the required name or escalation agent."); return;
    }
    const id=crypto.randomUUID();
    if(adding==="category") setCategories(prev=>[...prev,{id,name:draft.name.trim(),type:draft.type.trim(),defaultPriority:draft.priority,slaHours:hours,autoAssign:false,defaultAssignee:draft.agent || "Select agent."}]);
    else setEscalations(prev=>[...prev,{id,category:draft.type.trim(),priority:draft.priority,afterHours:hours,escalateTo:draft.agent,escalateDept:"",notifyManagement:false}]);
    setAdding(null);setBanner("Draft added. Use Save Configuration to persist your changes.");
  }


  /* Department agent assignments */
  const [deptAgents, setDeptAgents] = useState({
    hr:      "Select agent.",
    it:      "Select agent.",
    payroll: "Select agent.",
    admin:   "Select agent.",
  });

  /* SLA hours per priority */
  const [slaConfig, setSlaConfig] = useState<Record<Priority, number | null>>({
    Low:      null,
    Medium:   null,
    High:     null,
    Critical: null,
  });

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/ask-me/settings", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("failed");
        return res.json() as Promise<{
          settings: {
            categories: TicketCategory[];
            escalations: EscalationRule[];
            deptAgents: { hr: string; it: string; payroll: string; admin: string };
            slaConfig: Record<Priority, number | null>;
          };
          agents: string[];
        }>;
      })
      .then((data) => {
        if (cancelled) return;
        setCategories(data.settings.categories ?? INIT_CATEGORIES);
        setEscalations(data.settings.escalations ?? INIT_ESCALATIONS);
        setDeptAgents(data.settings.deptAgents ?? { hr: "Select agent.", it: "Select agent.", payroll: "Select agent.", admin: "Select agent." });
        setSlaConfig(data.settings.slaConfig ?? { Low: null, Medium: null, High: null, Critical: null });
        setAgents(data.agents?.length ? data.agents : DEPT_AGENTS);
      })
      .catch(() => {
        if (!cancelled) setBanner("Could not load settings from server.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function saveSettings(message: string) {
    setBanner(null);
    if (loading) return;
    const payload = { categories, escalations, deptAgents, slaConfig };
    try {
    const res = await fetch("/api/ask-me/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const j = (await res.json().catch(() => null)) as { error?: string } | null;
      setBanner(j?.error ?? "Could not save settings.");
      return;
    }
    setBanner(message);
    } catch {setBanner("Could not save settings. Please retry.");}
  }

  function toggleAutoAssign(id: string) {
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, autoAssign: !c.autoAssign } : c)),
    );
  }

  function removeCategory(id: string) {
    setCategories((prev) => prev.filter((c) => c.id !== id));
  }

  function toggleNotify(id: string) {
    setEscalations((prev) =>
      prev.map((e) => (e.id === id ? { ...e, notifyManagement: !e.notifyManagement } : e)),
    );
  }

  function removeEscalation(id: string) {
    setEscalations((prev) => prev.filter((e) => e.id !== id));
  }

  return (
    <>
      <div className="ph">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span className="sq"><HvIcon name="shield" /></span>
          <div>
            <h1>Helpdesk Settings</h1>
            <p style={{ marginTop: 2 }}>Manage ticket categories and escalation configuration</p>
          </div>
        </div>
      </div>

      {loading ? <div className="empty"><HvIcon name="clock" />Loading settings...</div> : null}
      {banner ? <div className="info" role="status"><HvIcon name="bell" />{banner}</div> : null}

      <div className="info amber"><HvIcon name="alert" />Assignment and escalation rules are stored configuration. Automatic routing and notifications are not active yet.</div>

      {adding && (
        <HvDialog
          page="ask-me"
          icon={adding === "category" ? "layers" : "trend"}
          titleId="settings-draft-title"
          title={adding === "category" ? "New category" : "New escalation rule"}
          onClose={() => setAdding(null)}
          footer={
            <>
              <button type="button" className="btn" onClick={() => setAdding(null)}>Cancel</button>
              <button type="button" className="btn primary" onClick={addDraft}>Add to draft</button>
            </>
          }
        >
          <div className="form">
            {adding === "category" && (
              <label className="f full">
                <span style={{ fontSize: 12, fontWeight: 600, color: "#344054" }}>Name</span>
                <input className="input" value={draft.name} onChange={e => setDraft(d => ({ ...d, name: e.target.value }))} />
              </label>
            )}
            <label className="f">
              <span style={{ fontSize: 12, fontWeight: 600, color: "#344054" }}>Category key</span>
              <input className="input" placeholder="HR, IT, Payroll..." value={draft.type} onChange={e => setDraft(d => ({ ...d, type: e.target.value }))} />
            </label>
            <label className="f">
              <span style={{ fontSize: 12, fontWeight: 600, color: "#344054" }}>Priority</span>
              <select className="input" value={draft.priority} onChange={e => setDraft(d => ({ ...d, priority: e.target.value as Priority }))}>
                {(["Low", "Medium", "High", "Critical"] as Priority[]).map(p => <option key={p}>{p}</option>)}
              </select>
            </label>
            <label className="f">
              <span style={{ fontSize: 12, fontWeight: 600, color: "#344054" }}>Hours</span>
              <input className="input" type="number" min="0.01" step="any" value={draft.hours} onChange={e => setDraft(d => ({ ...d, hours: e.target.value }))} />
            </label>
            <label className="f">
              <span style={{ fontSize: 12, fontWeight: 600, color: "#344054" }}>{adding === "rule" ? "Escalate to" : "Default agent (optional)"}</span>
              <select className="input" value={draft.agent} onChange={e => setDraft(d => ({ ...d, agent: e.target.value }))}>
                <option value="">Select agent</option>
                {agents.filter(a => a !== "Select agent.").map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            </label>
          </div>
        </HvDialog>
      )}

      <div className="grid g12" style={{ alignItems: "start" }}>
        <section className="card s6">
          <div className="ch">
            <h3>Ticket Categories</h3>
            <div className="r">
              <button type="button" className="btn sm primary" disabled={loading} onClick={() => startAdding("category")}>
                <HvIcon name="plus" />Add Category
              </button>
            </div>
          </div>

          {categories.length === 0 ? <div className="empty"><HvIcon name="layers" />No ticket categories configured.</div> : null}
          {categories.map((cat) => (
            <div key={cat.id} className={kit.item}>
              <div className={kit.itemHead}>
                <span style={{ minWidth: 0 }}>
                  <b>{cat.name}</b>
                  <small className={kit.muted} style={{ display: "block" }}>Type: {cat.type}</small>
                </span>
                <button
                  type="button"
                  className={`ibtn ${kit.right}`}
                  style={{ color: "var(--red)" }}
                  onClick={() => removeCategory(cat.id)}
                  aria-label={`Delete ${cat.name}`}
                >
                  <HvIcon name="trash" />
                </button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 24px", marginTop: 10 }}>
                <div>
                  <small className={kit.muted}>Default Priority</small>
                  <div><PriorityChip value={cat.defaultPriority} /></div>
                </div>
                <div>
                  <small className={kit.muted}>SLA (hours)</small>
                  <b style={{ display: "block" }} className={kit.num}>{cat.slaHours}h</b>
                </div>
              </div>

              <div className="sw" style={{ borderTop: "1px solid #f2f0f7", marginTop: 10, paddingBottom: 6 }}>
                <span style={{ fontSize: 12.5 }}>Auto-assign tickets</span>
                <Toggle checked={cat.autoAssign} onChange={() => toggleAutoAssign(cat.id)} />
              </div>

              <div>
                <small className={kit.muted}>Default Assignee</small>
                <b style={{ display: "block", fontSize: 12.5, fontWeight: 600 }}>{cat.defaultAssignee}</b>
              </div>
            </div>
          ))}
        </section>

        <section className="card s6">
          <div className="ch">
            <h3>Escalation Rules</h3>
            <div className="r">
              <button type="button" className="btn sm primary" disabled={loading} onClick={() => startAdding("rule")}>
                <HvIcon name="plus" />Add Rule
              </button>
            </div>
          </div>

          {escalations.length === 0 ? <div className="empty"><HvIcon name="trend" />No escalation rules configured.</div> : null}
          {escalations.map((rule) => (
            <div key={rule.id} className={kit.item}>
              <div className={kit.itemHead}>
                <span className={`chip ${ESCALATION_CAT_BADGE[rule.category] ?? "grey"}`}>{rule.category}</span>
                <PriorityChip value={rule.priority} />
                <button
                  type="button"
                  className={`ibtn ${kit.right}`}
                  style={{ color: "var(--red)" }}
                  onClick={() => removeEscalation(rule.id)}
                  aria-label="Delete rule"
                >
                  <HvIcon name="trash" />
                </button>
              </div>

              <p className={kit.itemText}>
                Escalate after <b>{rule.afterHours} hours</b>
              </p>

              <div style={{ marginTop: 8 }}>
                <small className={kit.muted}>Escalate To</small>
                <b style={{ display: "block", fontSize: 12.5, fontWeight: 600 }}>{rule.escalateTo}</b>
                {rule.escalateDept ? <small className={kit.muted}>{rule.escalateDept}</small> : null}
              </div>

              <div className="sw" style={{ borderTop: "1px solid #f2f0f7", marginTop: 10, paddingBottom: 0 }}>
                <span style={{ fontSize: 12.5 }}>Notify Management</span>
                <Toggle checked={rule.notifyManagement} onChange={() => toggleNotify(rule.id)} />
              </div>
            </div>
          ))}
        </section>
      </div>

      <div className="grid g12">
        <section className="card s6" style={{ display: "flex", flexDirection: "column" }}>
          <div className="ch">
            <h3>Department Agent Assignment</h3>
            <p>Assign support agents to handle specific departments</p>
          </div>

          <div style={{ flex: 1 }}>
            {(
              [
                { key: "hr",      label: "HR Department"      },
                { key: "it",      label: "IT Department"      },
                { key: "payroll", label: "Payroll Department" },
                { key: "admin",   label: "Admin Department"   },
              ] as const
            ).map(({ key, label }) => (
              <div key={key} className="sw">
                <label htmlFor={`dept-agent-${key}`}><b>{label}</b></label>
                <select
                  id={`dept-agent-${key}`}
                  className="input"
                  style={{ width: "60%" }}
                  value={deptAgents[key]}
                  onChange={(e) => setDeptAgents((prev) => ({ ...prev, [key]: e.target.value }))}
                >
                  {agents.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", borderTop: "1px solid var(--line)", paddingTop: 14, marginTop: 6 }}>
            <button type="button" className="btn primary" onClick={() => void saveSettings("Department assignments saved.")}>
              Save Changes
            </button>
          </div>
        </section>

        <section className="card s6" style={{ display: "flex", flexDirection: "column" }}>
          <div className="ch">
            <h3>Priority Levels Configuration</h3>
            <p>Configure SLA timelines for each priority level. Blank means not configured.</p>
          </div>

          <div style={{ flex: 1 }}>
            {(["Low", "Medium", "High", "Critical"] as Priority[]).map((p) => (
              <div key={p} className="sw">
                <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <PriorityChip value={p} />
                  <span style={{ fontSize: 12.5, color: "var(--ink-2)" }}>Response SLA</span>
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <input
                    className="input"
                    aria-label={`${p} response SLA hours`}
                    type="number"
                    min={1}
                    style={{ width: 84, textAlign: "right" }}
                    value={slaConfig[p] ?? ""}
                    onChange={(e) =>
                      setSlaConfig((prev) => ({ ...prev, [p]: e.target.value === "" ? null : Number(e.target.value) }))
                    }
                  />
                  <span className={kit.muted}>hours</span>
                </span>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", borderTop: "1px solid var(--line)", paddingTop: 14, marginTop: 6 }}>
            <button type="button" className="btn primary" onClick={() => void saveSettings("Priority SLA configuration saved.")}>
              Save Configuration
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
