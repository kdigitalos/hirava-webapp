/** `YYYY-MM-DD` → `DD-MM-YYYY` for table display. */
export function formatIsoDateToDisplay(iso: string): string {
  const parts = iso.trim().split("-");
  if (parts.length !== 3) return iso;
  const [y, m, d] = parts;
  if (!y || !m || !d) return iso;
  return `${d}-${m}-${y}`;
}

export function nextNumericCandidateId(existingIds: string[]): string {
  const nums = existingIds
    .map((id) => parseInt(id.replace(/\D/g, ""), 10))
    .filter((n) => Number.isFinite(n) && n > 0);
  const next = (nums.length ? Math.max(...nums) : 12_356_782) + 1;
  return String(next);
}
