import { HvIcon } from "@/features/hv/HvIcon";

import type { TaskSource } from "../tasks-data";
import styles from "../my-tasks.module.css";

// HvIcon has no book icon; "brief" stands in for Learning.
const SOURCE_ICON: Record<TaskSource, string> = { Leave: "cal", Learning: "brief", Onboarding: "file" };

export function TaskSourceIcon({ source }: { source: TaskSource }) {
  return (
    <span className={styles.src}>
      <span className="sq"><HvIcon name={SOURCE_ICON[source] ?? "file"} /></span>
      {source}
    </span>
  );
}
