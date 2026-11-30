#!/usr/bin/env python3
"""Check that every data-i18n* key used in the HTML pages exists in
js/translations.js with non-empty en, ru and am values.

Usage: python3 scripts/check_i18n.py   (exit code 1 on any problem)
"""
import glob, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LANGS = ("en", "ru", "am")
ATTRS = r"data-i18n(?:-alt|-title|-aria|-placeholder)?"

src = open(os.path.join(ROOT, "js", "translations.js"), encoding="utf-8").read()
# Each entry looks like:  key: { en: "...", ru: "...", am: "..." },
entries = {}
for m in re.finditer(r"^\s{2}(\w+):\s*\{(.*?)^\s{2}\},?", src, re.S | re.M):
    key, body = m.group(1), m.group(2)
    vals = {}
    for lang in LANGS:
        v = re.search(rf'^\s*{lang}:\s*"((?:[^"\\]|\\.)*)"', body, re.M)
        vals[lang] = v.group(1) if v else None
    entries[key] = vals

pages = sorted(glob.glob(os.path.join(ROOT, "*.html")) + glob.glob(os.path.join(ROOT, "**", "*.html"), recursive=True))
pages = sorted(set(pages))
used = {}
for page in pages:
    html = open(page, encoding="utf-8").read()
    for m in re.finditer(rf'\b({ATTRS})="([^"]+)"', html):
        if m.group(1) == "data-i18n-html":
            continue
        used.setdefault(m.group(2), set()).add(os.path.relpath(page, ROOT))

problems = 0
for key in sorted(used):
    where = ", ".join(sorted(used[key]))
    if key not in entries:
        print(f"MISSING  {key}  (used in {where})"); problems += 1
        continue
    for lang in LANGS:
        if not entries[key][lang]:
            print(f"EMPTY    {key}.{lang}  (used in {where})"); problems += 1

print(f"{len(used)} keys used across {len(pages)} page(s); {len(entries)} keys defined; {problems} problem(s)")
sys.exit(1 if problems else 0)
