"""Traces the logo artwork (artwork.png) into vector layers: gold, teal (top tone), dark (shade) and green (all). Writes *.d path files next to this script's working directory."""
import numpy as np, potrace, time
from PIL import Image
im = Image.open(__import__("os").path.join(__import__("os").path.dirname(__file__), "artwork.png")).convert("RGBA").resize((2048, 2048), Image.LANCZOS)
a = np.array(im).astype(int); r, g, b, al = a[...,0], a[...,1], a[...,2], a[...,3]
gold = (al > 110) & (r > 120)
green = (al > 110) & (r <= 120)
teal = green & (b >= 50)
dark = green & (b < 50)
def trace(mask, name):
    t = time.time()
    bm = potrace.Bitmap(~mask)
    p = bm.trace(turdsize=6, turnpolicy=potrace.POTRACE_TURNPOLICY_MINORITY, alphamax=1.0, opticurve=True, opttolerance=0.2)
    parts = []
    for c in p:
        s = c.start_point; d = [f"M{s.x/2:.1f},{s.y/2:.1f}"]
        for seg in c.segments:
            if seg.is_corner: d.append(f"L{seg.c.x/2:.1f},{seg.c.y/2:.1f}L{seg.end_point.x/2:.1f},{seg.end_point.y/2:.1f}")
            else: d.append(f"C{seg.c1.x/2:.1f},{seg.c1.y/2:.1f} {seg.c2.x/2:.1f},{seg.c2.y/2:.1f} {seg.end_point.x/2:.1f},{seg.end_point.y/2:.1f}")
        parts.append("".join(d) + "Z")
    open(f"{name}.d", "w").write("".join(parts)); print(name, len(parts), round(time.time() - t, 1), "s")
trace(gold, "gold"); trace(green, "green"); trace(teal, "teal"); trace(dark, "dark")
