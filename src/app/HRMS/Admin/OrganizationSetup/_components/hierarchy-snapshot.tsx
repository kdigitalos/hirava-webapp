import { HvIcon } from "@/features/hv/HvIcon";

import type { HierarchyNode } from "./mock-data";

const TONE: Record<HierarchyNode["tone"], [icon: string, tone: string]> = {
  ceo: ["building", "ic-blue"],
  director: ["users", ""],
  team: ["layers", "ic-green"],
};

function HierarchyRow({ node, indent }: { node: HierarchyNode; indent: number }) {
  const [icon, tone] = TONE[node.tone] ?? TONE.team;
  return (
    <>
      <div className="li" style={{ marginLeft: indent * 22 }}>
        <span className={`sq ${tone}`.trim()} style={{ width: 32, height: 32, borderRadius: 10 }}><HvIcon name={icon} /></span>
        <div className="t">
          <b>{node.title}</b>
          <small>{node.subtitle}</small>
        </div>
      </div>
      {node.children?.map((child) => (
        <HierarchyRow key={child.id} node={child} indent={indent + 1} />
      ))}
    </>
  );
}

export function HierarchySnapshot({ root }: { root: HierarchyNode }) {
  return (
    <section className="card s6">
      <div className="ch">
        <h3>Organization Hierarchy Snapshot</h3>
        <div className="r">
          <button type="button" className="more">
            <HvIcon name="link" />
            View Full Org Chart
          </button>
        </div>
      </div>
      <div className="list" style={{ maxHeight: 340, overflowY: "auto" }}>
        <HierarchyRow node={root} indent={0} />
      </div>
    </section>
  );
}
