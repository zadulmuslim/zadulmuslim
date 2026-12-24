#!/usr/bin/env python3
"""Checks hadith references used by the guides against the hadith editions and
writes src/data/hadith-ref-map.json (standard number -> our site's number).

Usage: python3 scripts/guide/check-refs.py /path/to/editions
Each ref in src/data/*.ts written as  refs: ["bukhari:247"]  must carry a
needle in scripts/guide/needles.json: {"bukhari:247": "arabic words"}.
"""
import json, re, sys, pathlib, unicodedata

root = pathlib.Path(__file__).resolve().parents[2]
editions = pathlib.Path(sys.argv[1])
needles = json.loads((root / "scripts/guide/needles.json").read_text())

def norm(s):
    s = re.sub(r"[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]", "", s)
    s = re.sub(r"[\u0622\u0623\u0625\u0671]", "\u0627", s).replace("\u0649", "\u064A").replace("\u0629", "\u0647")
    return re.sub(r"\s+", " ", s)

used = set()
for f in (root / "src/data").glob("*.ts"):
    used |= set(re.findall(r'"([a-z]+:\d+)"', f.read_text()))

used |= set(needles)
cache, out, bad = {}, {}, []
for ref in sorted(used):
    book, n = ref.split(":")
    n = int(n)
    if book not in cache:
        cache[book] = json.loads((editions / f"ara-{book}.min.json").read_text())["hadiths"]
    hs = cache[book]
    cands = [h for h in hs if int(float(str(h.get("arabicnumber") or h["hadithnumber"]))) == n] if book == "muslim" else [h for h in hs if int(h["hadithnumber"]) == n]
    needle = needles.get(ref)
    if needle is None:
        bad.append(f"{ref}: no needle")
        continue
    hit = next((h for h in cands if norm(needle) in norm(h["text"])), None)
    if not hit:
        bad.append(f"{ref}: needle not found ({len(cands)} candidates)")
        continue
    out[ref] = int(hit["hadithnumber"])

(root / "src/data/hadith-ref-map.json").write_text(json.dumps(out, ensure_ascii=False, indent=0) + "\n")
print(f"{len(out)} ok")
for b in bad:
    print("BAD", b)
sys.exit(1 if bad else 0)
