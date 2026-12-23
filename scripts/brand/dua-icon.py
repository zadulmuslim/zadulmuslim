"""Du'a & dhikr icon: cupped hands, line art filled in the section-icon colours. Run from the repo root."""
# Own line drawing of the cupped-hands pose, in 800-unit space then scaled to the 64 grid.
INK="#163a52"; SKIN="#f9cfa8"; CREASE="#163a52"
def T(x,y): return f"{(x-400)*0.116+32:.2f} {(y-190)*0.116+8:.2f}"
def path(cmds):
    out=[]
    for c in cmds:
        op, *pts = c
        out.append(op + " ".join(T(*p) for p in pts))
    return " ".join(out)
left = path([("M",(242,598)),("L",(242,548)),("C",(232,515),(190,478),(178,440)),("L",(158,352)),
  ("C",(152,325),(190,320),(198,345)),("L",(214,392)),("L",(244,238)),
  ("C",(250,210),(282,212),(278,240)),("L",(284,222)),("C",(290,196),(326,196),(326,226)),
  ("L",(332,240)),("C",(338,215),(372,220),(366,248)),("L",(372,272)),("C",(380,255),(404,262),(400,288)),
  ("L",(400,500)),("L",(372,544)),("L",(372,598))])
fingers = path([("M",(264,252)),("L",(254,365)),("M",(308,232)),("L",(300,378)),("M",(352,255)),("L",(350,385))])
crease = path([("M",(214,405)),("C",(250,420),(282,445),(292,470))])
sw=2.2
icon=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><g id="h"><path d="{left}" fill="{SKIN}" stroke="{INK}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round"/>
<path d="{fingers}" stroke="{INK}" stroke-width="{sw}" stroke-linecap="round"/><path d="{crease}" stroke="{INK}" stroke-width="{sw}" stroke-linecap="round"/></g>
<use href="#h" transform="translate(64 0) scale(-1 1)"/></svg>'''
open("public/icons/sections/dua.svg","w").write(icon)
