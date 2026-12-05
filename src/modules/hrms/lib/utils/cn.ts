/** Join class names; falsy values are skipped (Tailwind-friendly). */
export function cn(
  ...classes: Array<string | undefined | null | false>
): string {
  return classes.filter(Boolean).join(" ");
}
