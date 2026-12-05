// Anything that is not a letter (any script). Constructor form because the
// "u" flag regex literal needs an ES2018 target and tsconfig targets ES2017.
const NON_LETTER = new RegExp("[^\\p{L}]", "gu");

/**
 * Avatar initials shared by every screen.
 *
 * Takes the first letter of the first two words that contain a letter, so
 * punctuation and symbols never leak into an avatar:
 *   "Priya Pillai"            -> "PP"
 *   "TEST (Recruiter Sharma)" -> "TR"   (not "T(")
 *   "Ahmed"                   -> "AH"
 * Accepts several parts (e.g. first and last name); empty parts are ignored.
 */
export function initialsOf(...parts: Array<string | null | undefined>): string {
  return initialsOr("?", ...parts);
}

/** Same as initialsOf, with a custom fallback when no letter is found. */
export function initialsOr(fallback: string, ...parts: Array<string | null | undefined>): string {
  const words = parts
    .filter((p): p is string => typeof p === "string")
    .join(" ")
    .split(/\s+/)
    .map((w) => w.replace(NON_LETTER, ""))
    .filter(Boolean);
  if (words.length === 0) return fallback;
  if (words.length === 1) return Array.from(words[0]!).slice(0, 2).join("").toUpperCase();
  return (Array.from(words[0]!)[0]! + Array.from(words[1]!)[0]!).toUpperCase();
}

const ONLY_LETTERS = new RegExp("^\\p{L}{1,3}$", "u");

/**
 * Initials to show for `name` when the caller (often an API payload) already
 * supplied some. Precomputed values like "T(" (first char of "TEST" + first
 * char of "(Recruiter …)") are discarded and rebuilt from the name.
 */
export function avatarInitials(name: string | null | undefined, given?: string | null): string {
  const g = given?.trim() ?? "";
  if (g && ONLY_LETTERS.test(g)) return g.toUpperCase();
  return name?.trim() ? initialsOf(name) : initialsOf(g);
}
