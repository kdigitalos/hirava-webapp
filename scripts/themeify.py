"""Replace hard-coded violet accent colours in new-frontend/src with theme tokens (var(--ac*, <original>))."""
import os, re, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src")
SKIP = {os.path.normcase(os.path.join(ROOT, p)) for p in [r"modules\hrms\config\themes.ts", r"features\workspace\theme-palette.css", r"features\shifts\Shifts.tsx"]}
TOKEN = {
  "7c3aed": "--ac", "873cf2": "--ac",
  "7033da": "--ac-2", "6d28d9": "--ac-2",
  "5b21b6": "--ac-deep", "4c1d95": "--ac-deep",
  "8b5cf6": "--ac-light", "9a64f4": "--ac-light", "a78bfa": "--ac-light",
  "c4b5fd": "--ac-lighter",
  "ddd6fe": "--ac-line", "dfd4fc": "--ac-line", "ddd2fa": "--ac-line", "d9ccfb": "--ac-line", "e4dcfb": "--ac-line",
  "ede9fe": "--ac-soft-2", "f1eafd": "--ac-soft-2", "f0ebfb": "--ac-soft-2",
  "f5f3ff": "--ac-soft", "f4efff": "--ac-soft", "f4f1fe": "--ac-soft",
  "6366f1": "--ac-end", "5164f3": "--ac-end",
}
alt = "|".join(TOKEN)
RX = re.compile(r"(?<![\w-])#(" + alt + r")([0-9a-fA-F]{2})?(?![0-9a-fA-F])", re.I)
def sub(m):
    hexv, alpha = m.group(1).lower(), m.group(2)
    v = f"var({TOKEN[hexv]},#{hexv})"
    if alpha:
        pct = round(int(alpha, 16) / 255 * 100, 1)
        return f"color-mix(in srgb,{v} {pct:g}%,transparent)"
    return v
def protect(text):
    # Do not touch values already inside a var(--x,#hex) fallback.
    return re.sub(r"var\(--[\w-]+,\s*#[0-9a-fA-F]{6,8}\)", lambda m: m.group(0).replace("#", "\x00"), text)
total, files = 0, 0
write = "--write" in sys.argv
for d, _, fs in os.walk(ROOT):
    for f in fs:
        if not f.endswith((".css", ".tsx", ".ts")): continue
        p = os.path.join(d, f)
        if os.path.normcase(p) in SKIP: continue
        t = open(p, encoding="utf-8").read()
        safe = protect(t)
        n = len(RX.findall(safe))
        if not n: continue
        new = RX.sub(sub, safe).replace("\x00", "#")
        total += n; files += 1
        if write: open(p, "w", encoding="utf-8", newline="").write(new)
        else: print(n, os.path.relpath(p, ROOT))
print("replacements", total, "files", files, "written" if write else "(dry run)")
