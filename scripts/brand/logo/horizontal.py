import re, sys
sys.path.insert(0, "/home/claude/logo")
from util import shot, matra
def sub(d): return [p + "Z" for p in d.split("Z") if p.strip()]
def bbox(p):
    n = [float(v) for v in re.findall(r"-?\d+\.?\d*", p)]; return min(n[0::2]), min(n[1::2]), max(n[0::2]), max(n[1::2])
L = {k: sub(open(f"{k}.d").read()) for k in ["green", "teal", "dark", "gold"]}
def group(fn): return {k: "".join(p for p in ps if fn(bbox(p), k)) for k, ps in L.items()}
mark = group(lambda b, k: k == "gold" and b[3] < 345)
w1 = group(lambda b, k: not (k == "gold" and b[3] < 345) and b[1] < 500 or (k == "gold" and 470 < b[1] < 500))
w2 = group(lambda b, k: 500 <= b[1] < 815)
tag = group(lambda b, k: b[1] >= 815)
def union_bbox(g):
    bs = [bbox(p) for k in g for p in sub(g[k])] if any(g.values()) else []
    return min(b[0] for b in bs), min(b[1] for b in bs), max(b[2] for b in bs), max(b[3] for b in bs)
def layers(g, col, tf=""):
    t, d, gd = col
    return (f'<g transform="{tf}"><path d="{g["green"]}" fill="{d}"/><path d="{g["teal"]}" fill="{t}"/>'
            f'<path d="{g["dark"]}" fill="{d}"/><path d="{g["gold"]}" fill="{gd}"/></g>')
# headline (matra) of each word: render the dark+teal union alone and measure
def headline(g):
    b = union_bbox(g)
    d = g["green"]
    svg_d = d
    top, bot, _, _ = matra(svg_d, 1024, 1024, 0.6)
    return top
b1, b2, bm, bt = union_bbox(w1), union_bbox(w2), union_bbox(mark), union_bbox(tag)
h1, h2 = headline(w1), headline(w2)
print("bbox", [round(v) for v in b1], [round(v) for v in b2], "headlines", h1, h2)
b2 = union_bbox(w2); bt = union_bbox(tag); print("w2", [round(v) for v in b2], "tag", [round(v) for v in bt])
BLUE = ("#0b5f8a", "#0d3550", "#d4a12a"); WHITE = ("#ffffff", "#cfe6f3", "#e9b949")
GAP = 34
dx2, dy2 = b1[2] + GAP - b2[0], h1 - h2
wx0, wx1 = b1[0], b2[2] + dx2
wy1 = max(b1[3], b2[3] + dy2)
def build(col, variant, with_tag=True):
    parts = [layers(w1, col), layers(w2, col, f"translate({dx2} {dy2})")]
    ts = 1.32; tw = (bt[2] - bt[0]) * ts
    ty = wy1 + 26
    tx = (wx0 + wx1) / 2 - tw / 2
    y0 = b1[1]; y1 = wy1
    if with_tag:
        parts.append(layers(tag, col, f"translate({tx} {ty}) scale({ts}) translate({-bt[0]} {-bt[1]})"))
        y1 = ty + (bt[3] - bt[1]) * ts
    x0 = wx0
    if variant == "left":
        mh = (y1 - y0) * 0.98; ms = mh / (bm[3] - bm[1]); mw = (bm[2] - bm[0]) * ms
        mx = wx0 - 48 - mw
        parts.insert(0, layers(mark, col, f"translate({mx} {y0 + (y1 - y0 - mh) / 2}) scale({ms}) translate({-bm[0]} {-bm[1]})"))
        x0 = mx
    else:  # dome stays where the artwork has it: on the rising stroke of "ল"
        parts.insert(0, layers(mark, col)); y0 = bm[1]
    pad = 8
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0-pad:.0f} {y0-pad:.0f} {wx1-x0+2*pad:.0f} {y1-y0+2*pad:.0f}">{"".join(parts)}</svg>'
import os; os.makedirs("h", exist_ok=True)
for v in ["left", "top"]:
    open(f"h/logo-h-{v}.svg", "w").write(build(BLUE, v)); open(f"h/logo-h-{v}-white.svg", "w").write(build(WHITE, v))
open("h/logo-h-compact.svg", "w").write(build(BLUE, "left", False)); open("h/logo-h-compact-white.svg", "w").write(build(WHITE, "left", False))
import base64
u = lambda f: "data:image/svg+xml;base64," + base64.b64encode(open(f, "rb").read()).decode()
html = f'''<div style="background:#eef1f3;padding:16px;width:1100px;display:flex;flex-direction:column;gap:14px">
<div style="background:#fff;padding:24px;border-radius:14px"><img src="{u("h/logo-h-left.svg")}" style="height:150px"></div>
<div style="background:#fff;padding:24px;border-radius:14px"><img src="{u("h/logo-h-top.svg")}" style="height:190px"></div>
<div style="background:#0d3550;padding:24px;border-radius:14px"><img src="{u("h/logo-h-left-white.svg")}" style="height:110px"></div>
<div style="background:#fff;height:68px;display:flex;align-items:center;gap:12px;padding:0 16px;border-radius:10px;width:390px"><span style="font-size:22px">☰</span><img src="{u("h/logo-h-left.svg")}" style="height:46px"></div>
<div style="background:#fff;height:68px;display:flex;align-items:center;gap:12px;padding:0 16px;border-radius:10px;width:390px"><span style="font-size:22px">☰</span><img src="{u("h/logo-h-compact.svg")}" style="height:44px"></div></div>'''
shot(html, "/tmp/h.png", 1132, 760)
