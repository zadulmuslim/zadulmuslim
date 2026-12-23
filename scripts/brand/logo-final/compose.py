import re, json, sys, base64
sys.path.insert(0, "/home/claude/logo")
from util import shot
def sub(d): return [p + "Z" for p in d.split("Z") if p.strip()]
def bbox(p):
    n = [float(v) for v in re.findall(r"-?\d+\.?\d*", p)]; return min(n[0::2]), min(n[1::2]), max(n[0::2]), max(n[1::2])
tag = "".join(p for p in sub(open("/home/claude/logo2/green.d").read()) if bbox(p)[1] >= 815)
bs = [bbox(p) for p in sub(tag)]; tb = (min(b[0] for b in bs), min(b[1] for b in bs), max(b[2] for b in bs), max(b[3] for b in bs))
X0, X1 = 62, 1116
s = (X1 - X0) / (tb[2] - tb[0]); ty = 432
stops = json.load(open("stops.json"))
st = "".join(f'<stop offset="{(x-60)/(1118-60):.3f}" stop-color="rgb({c[0]},{c[1]},{c[2]})"/>' for x, c in stops)
mark = open("mark.d").read()
H = ty + (tb[3] - tb[1]) * s + 12
def svg(tagcol="#0f4a34", white=False, with_tag=True):
    fill = "#fff" if white else "url(#g)"
    h = H if with_tag else 428
    t = f'<path d="{tag}" fill="{tagcol}" transform="translate({X0} {ty}) scale({s:.4f}) translate({-tb[0]:.1f} {-tb[1]:.1f})"/>' if with_tag else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="52 32 1074 {h-32:.0f}"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="60" y1="0" x2="1118" y2="0">{st}</linearGradient></defs>'
            f'<path d="{mark}" fill="{fill}"/>{t}</svg>')
open("logo.svg", "w").write(svg()); open("logo-white.svg", "w").write(svg("#ffffff", True))
open("logo-compact.svg", "w").write(svg(with_tag=False)); open("logo-compact-white.svg", "w").write(svg(white=True, with_tag=False))
print("viewbox h", H - 32)
u = lambda f: "data:image/svg+xml;base64," + base64.b64encode(open(f, "rb").read()).decode()
shot(f'<div style="background:#eef1f3;padding:14px;display:flex;flex-direction:column;gap:12px;width:820px"><div style="background:#fff;padding:16px"><img src="{u("logo.svg")}" width="640"></div><div style="background:#0d3550;padding:16px"><img src="{u("logo-white.svg")}" width="640"></div><div style="background:#fff;padding:10px;width:380px;display:flex;gap:10px;align-items:center">☰<img src="{u("logo-compact.svg")}" height="32"></div></div>', "/tmp/l3.png", 850, 760)
