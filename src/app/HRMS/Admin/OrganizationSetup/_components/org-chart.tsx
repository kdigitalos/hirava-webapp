"use client";

// Org chart tree; node cards use the prototype tokens (purple soft surface, tag, chip, avatar).

import { useState } from "react";

import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar } from "@/features/hv/primitives";
import { Empty } from "@/features/hr-operations/hv-kit";

import type { OrgNode } from "./reporting-hierarchy-types";
import styles from "./org-chart.module.css";

type DragState = { id: string; parentId: string | null } | null;

type OrgChartProps = {
  roots: OrgNode[];
  collapsed: Set<string>;
  onToggle: (id: string) => void;
  filtering: boolean;
  highlightIds: Set<string>;
  reorderEnabled: boolean;
  onReorder: (parentId: string | null, orderedIds: string[]) => void;
  onAddChild: (node: OrgNode) => void;
  onRemove: (node: OrgNode) => void;
};

export function OrgChart({
  roots,
  collapsed,
  onToggle,
  filtering,
  highlightIds,
  reorderEnabled,
  onReorder,
  onAddChild,
  onRemove,
}: OrgChartProps) {
  const [drag, setDrag] = useState<DragState>(null);
  const [overId, setOverId] = useState<string | null>(null);

  function handleDrop(target: OrgNode, parentId: string | null, siblings: OrgNode[]) {
    setOverId(null);
    const dragged = drag;
    setDrag(null);
    if (!dragged || dragged.parentId !== parentId || dragged.id === target.id) return;
    const ids = siblings.map((s) => s.id).filter((id) => id !== dragged.id);
    const targetIndex = ids.indexOf(target.id);
    if (targetIndex === -1) return;
    ids.splice(targetIndex, 0, dragged.id);
    onReorder(parentId, ids);
  }

  function renderNode(node: OrgNode, parentId: string | null, siblings: OrgNode[]) {
    const hasChildren = node.children.length > 0;
    const isCollapsed = collapsed.has(node.id);
    const showChildren = hasChildren && (filtering || !isCollapsed);
    const isHighlighted = highlightIds.has(node.id);
    const dimmed = filtering && highlightIds.size > 0 && !isHighlighted;
    const draggable = reorderEnabled && !filtering;
    const isDragOver = overId === node.id && drag?.parentId === parentId && drag?.id !== node.id;
    const canToggle = hasChildren && !filtering;

    return (
      <li key={node.id}>
        <div
          draggable={draggable}
          onClick={() => {
            if (canToggle) onToggle(node.id);
          }}
          onDragStart={(e) => {
            if (!draggable) return;
            e.stopPropagation();
            setDrag({ id: node.id, parentId });
          }}
          onDragEnd={() => {
            setDrag(null);
            setOverId(null);
          }}
          onDragOver={(e) => {
            if (!draggable || !drag || drag.parentId !== parentId || drag.id === node.id) return;
            e.preventDefault();
            e.stopPropagation();
            setOverId(node.id);
          }}
          onDragLeave={() => setOverId((cur) => (cur === node.id ? null : cur))}
          onDrop={(e) => {
            if (!draggable) return;
            e.preventDefault();
            e.stopPropagation();
            handleDrop(node, parentId, siblings);
          }}
          className={[
            styles.node,
            isHighlighted ? styles.hit : "",
            isDragOver ? styles.over : "",
            dimmed ? styles.dim : "",
            draggable ? styles.grab : canToggle ? styles.click : "",
          ].filter(Boolean).join(" ")}
          title={
            canToggle
              ? `${node.directReportCount} direct report${node.directReportCount === 1 ? "" : "s"} — click to ${showChildren ? "collapse" : "expand"}`
              : draggable
                ? "Drag to reorder"
                : undefined
          }
        >
          <NodeAvatar node={node} />
          <b className={styles.name} title={node.name}>
            {node.name}
          </b>
          <span className={`tag ${styles.desig}`}>{node.designation}</span>
          <small className={styles.dept}>{node.department}</small>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAddChild(node);
            }}
            aria-label={`Add direct report to ${node.name}`}
            title="Add direct report"
            className={styles.add}
          >
            <HvIcon name="plus" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRemove(node);
            }}
            draggable={false}
            aria-label={`Remove ${node.name}`}
            title="Remove from chart"
            className={styles.remove}
          >
            <HvIcon name="trash" />
          </button>

          {hasChildren && !showChildren && (
            <span className={`chip ${styles.count}`}>
              +{node.directReportCount}
            </span>
          )}
        </div>

        {showChildren && (
          <ul>
            {node.children.map((child) => renderNode(child, node.id, node.children))}
          </ul>
        )}
      </li>
    );
  }

  if (roots.length === 0) {
    return <Empty icon="search">No employees match your filters.</Empty>;
  }

  return (
    <ul className={styles.tree}>
      {roots.map((root) => renderNode(root, null, roots))}
    </ul>
  );
}

function NodeAvatar({ node }: { node: OrgNode }) {
  if (node.avatarPhoto) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={node.avatarPhoto} alt={node.name} className={styles.photo} />
    );
  }
  return <Avatar name={node.name} initials={node.initials} size="lg" />;
}
