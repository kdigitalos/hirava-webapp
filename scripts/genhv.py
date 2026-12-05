"""Generate new-frontend/src/styles/hv.css from the approved HTML prototype.

Shared rules from new screens/assets/hv.css are scoped under `.hv`; each page's own <style> block is
scoped under `.hv[data-page=<page>]`. Keyframes are renamed hv-* so they never clash with Tailwind.
Usage: python genhv.py
"""
import re, glob, os

PROTO = r"C:/Users/ahfi7/Desktop/Hirava/new screens"
OUT = r"C:/Users/ahfi7/Desktop/Hirava/new-frontend/src/styles/hv.css"
# shell, body/background, reveal-on-scroll, screenshot mode, chat widget, tooltip: not part of page content
SKIP = [(1, 84), (88, 90), (234, 236), (257, 259), (276, 276), (280, 292), (323, 359), (398, 409)]
KF = set()


def scope(css, prefix):
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    KF.update(re.findall(r"@keyframes\s+([\w-]+)", css))
    out, stack, buf = "", [], ""
    for t in re.split(r"([{}])", css):
        if t == "{":
            head = buf.strip(); buf = ""
            if head.startswith("@media") or head.startswith("@supports"):
                stack.append("m"); out += head + "{"
            elif head.startswith("@keyframes"):
                stack.append("k"); out += head + "{"
            elif stack and stack[-1] == "k":
                stack.append("f"); out += head + "{"
            else:
                sels = []
                for s in head.split(","):
                    s = s.strip()
                    if not s:
                        continue
                    s = re.sub(r"^html(\.\w+)?\s+", "", s)
                    s = re.sub(r"^body\s*", "", s)
                    if s in (":root", "html", "body", "*", ""):
                        s = ""
                    sels.append((prefix + " " + s).strip())
                stack.append("r"); out += ",".join(sels) + "{"
        elif t == "}":
            out += buf + "}"; buf = ""
            if stack:
                stack.pop()
        else:
            buf += t
    return out


def rename_kf(css):
    for n in sorted(KF, key=len, reverse=True):
        css = re.sub(r"@keyframes\s+" + n + r"\b", "@keyframes hv-" + n, css)
        css = re.sub(r"(animation(?:-name)?\s*:[^;}]*?)(?<![\w-])" + n + r"(?![\w-])", lambda m: m.group(1) + "hv-" + n, css)
    return css


lines = open(os.path.join(PROTO, "assets/hv.css"), encoding="utf-8").read().split("\n")
shared = "\n".join(l for i, l in enumerate(lines, 1) if not any(a <= i <= b for a, b in SKIP))
parts = [scope(shared, ".hv")]
for path in sorted(glob.glob(os.path.join(PROTO, "*.html"))):
    page = os.path.basename(path)[:-5]
    html = open(path, encoding="utf-8").read()
    for block in re.findall(r"<style>(.*?)</style>", html, flags=re.S):
        parts.append(f"/* {page} */\n" + scope(block, f'.hv[data-page="{page}"]'))

VARS = (".hv{--purple:#7c3aed;--purple-2:#7033da;--purple-soft:#f4efff;--purple-soft-2:#f1eafd;--purple-line:#dfd4fc;"
        "--purple-dot:#9a64f4;--logo-grad:linear-gradient(135deg,#5164f3,#873cf2);--ink:#172033;--ink-2:#475467;--muted:#788195;"
        "--muted-2:#98a2b3;--line:#eaebf1;--line-2:#e2e3ed;--head:#f7f5fc;--head-ink:#79748e;--row-hover:#fbf9ff;--green:#059669;"
        "--green-bg:#ecfdf5;--amber:#b45309;--amber-bg:#fef3c7;--red:#dc2626;--red-bg:#fef2f2;--blue:#4f46e5;--blue-bg:#eef2ff;"
        "--teal:#0d9488;--teal-bg:#f0fdfa;--r:18px;--r-sm:10px;--sh:0 3px 18px #33334b08;--sh-2:0 12px 30px #1b18321a;"
        "--sh-3:0 30px 70px #1b183233;--ease:cubic-bezier(.22,1,.36,1);"
        "color:var(--ink);font-size:13px;line-height:1.45;display:flex;flex-direction:column;gap:18px;min-width:0}\n"
        ".hv *,.hv *::before,.hv *::after{box-sizing:border-box}\n"
        ".hv button{cursor:pointer;background:none;border:0;font:inherit;color:inherit}.hv a{color:inherit;text-decoration:none}"
        ".hv h1,.hv h2,.hv h3,.hv h4,.hv p{margin:0}.hv input,.hv select,.hv textarea{font:inherit;color:inherit}\n")
# frosted look of the aurora theme without backdrop-filter (keeps inline fixed modals working)
GLASS = (".hv .card{background:#ffffffd9;border-color:#ffffffb3;box-shadow:0 1px 0 #ffffff inset,0 10px 30px -12px #4c1d9524}"
         ".hv .card.lift:hover{box-shadow:0 1px 0 #ffffff inset,0 22px 44px -16px #4c1d9540}.hv .subnav{background:#ffffffcc}\n"
         "/* Tailwind also defines .ring (box-shadow outline); the prototype .ring is a donut wrapper. */\n"
         ".hv .ring{box-shadow:none!important}\n"
         ".hv .qa-h{font-size:11px;font-weight:700;letter-spacing:1.2px;color:#7b8295}\n")
HEAD = ("/* Generated from the approved HTML prototype (new screens/). Do not edit by hand:\n"
        "   change the prototype, then run scratchpad genhv.py. Scoped to .hv / .hv[data-page=...]. */\n")
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, "w", encoding="utf-8").write(HEAD + VARS + rename_kf("\n".join(parts)) + "\n" + GLASS)
print("wrote", OUT, os.path.getsize(OUT), "bytes; keyframes:", sorted(KF))
# Theme support: swap the prototype's fixed violet values for theme tokens (usage: python scripts/themeify.py [--write]).
import subprocess, sys
subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "themeify.py"), "--write"], check=True)
