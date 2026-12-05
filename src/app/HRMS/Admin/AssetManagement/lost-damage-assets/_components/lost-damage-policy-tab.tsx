"use client";

import { useCallback, useEffect, useState } from "react";

import type { LostDamageWorkflowVisual } from "@/generated/prisma/enums";

import { HvIcon } from "@/features/hv/HvIcon";

type PolicyGuidelineDto = {
  id: string;
  sortOrder: number;
  title: string;
  body: string;
};

type WorkflowStepDto = {
  id: string;
  sortOrder: number;
  title: string;
  description: string;
  visual: LostDamageWorkflowVisual;
};

function WorkflowNode({ visual }: { visual: LostDamageWorkflowVisual }) {
  if (visual === "PURPLE_DOCUMENT") return <span className="sq"><HvIcon name="file" /></span>;
  if (visual === "GREEN_DOLLAR") return <span className="sq ic-green"><HvIcon name="wallet" /></span>;
  return <span className="sq ic-blue"><HvIcon name="check" /></span>;
}

export function LostDamagePolicyTab() {
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [guidelines, setGuidelines] = useState<PolicyGuidelineDto[]>([]);
  const [steps, setSteps] = useState<WorkflowStepDto[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setErr(null);
    try {
      const res = await fetch("/api/lost-damage-policy", { cache: "no-store", credentials: "include" });
      if (!res.ok) {
        const t = await res.text();
        setErr(t.slice(0, 120) || `Failed (${res.status})`);
        setGuidelines([]);
        setSteps([]);
        return;
      }
      const data = (await res.json()) as {
        policyGuidelines: PolicyGuidelineDto[];
        workflowSteps: WorkflowStepDto[];
      };
      setGuidelines(data.policyGuidelines);
      setSteps(data.workflowSteps);
    } catch {
      setErr("Could not load policy");
      setGuidelines([]);
      setSteps([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return <div className="empty"><HvIcon name="clock" />Loading policy…</div>;
  }

  if (err) {
    return <div className="info amber"><HvIcon name="alert" />{err}</div>;
  }

  return (
    <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))" }}>
      <section className="card">
        <div className="ch"><h3>Policy Guidelines</h3><p>Important rules and procedures for asset incidents</p></div>
        <div className="list">
          {guidelines.map((g) => (
            <div key={g.id} className="li" style={{ alignItems: "flex-start" }}>
              <span className="sq"><HvIcon name="shield" /></span>
              <div className="t">
                <b>{g.title}</b>
                <small style={{ whiteSpace: "normal" }}>{g.body}</small>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <div className="ch"><h3>Approval Workflow</h3><p>Standard process for incident claim approval</p></div>
        <div className="list">
          {steps.map((s) => (
            <div key={s.id} className="li" style={{ alignItems: "flex-start" }}>
              <WorkflowNode visual={s.visual} />
              <div className="t">
                <b>{s.title}</b>
                <small style={{ whiteSpace: "normal" }}>{s.description}</small>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
