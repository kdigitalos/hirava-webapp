// Prototype chip colours for Ask Me ticket priority / status (new screens/ask-me.html).
const PRIORITY_TONE: Record<string, string> = {
  critical: "red",
  high: "amber",
  medium: "blue",
  low: "grey",
};

const STATUS_TONE: Record<string, string> = {
  open: "amber",
  "in progress": "blue",
  in_progress: "blue",
  escalated: "red",
  resolved: "green",
  closed: "grey",
};

export function PriorityChip({ value }: { value: string }) {
  return <span className={`chip ${PRIORITY_TONE[value.toLowerCase()] ?? "grey"}`}>{value}</span>;
}

export function StatusChip({ value }: { value: string }) {
  return <span className={`chip ${STATUS_TONE[value.toLowerCase()] ?? "grey"} dot`}>{value}</span>;
}
