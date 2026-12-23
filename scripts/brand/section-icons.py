"""Generates the site's section icons (public/icons/sections/*.svg).
One illustrated style: 64x64, 2px ink outline, flat brand colours."""
import os
INK = "#163a52"; BLUE = "#1a78ad"; SKY = "#cfe6f3"; GOLD = "#f0b44c"; CREAM = "#fdf4e1"; GREEN = "#3e9b6b"; MINT = "#d6f0e2"; CORAL = "#ec8a6a"; ROSE = "#f7d2c4"; WHITE = "#ffffff"
S = f'stroke="{INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"'
import re
def _dedupe(tag):
    # an element may override the shared stroke width: keep the last one
    ws = re.findall(r'stroke-width="[^"]*"', tag)
    if len(ws) > 1:
        tag = re.sub(r'\s*stroke-width="[^"]*"', "", tag)
        tag = tag.replace("/>", f" {ws[-1]}/>", 1) if tag.endswith("/>") else tag[:-1] + f" {ws[-1]}>"
    return tag
def svg(body):
    body = re.sub(r"<[^<>]+>", lambda m: _dedupe(m.group(0)), body)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">{body}</svg>'

ICONS = {
"quran": f'''<path d="M14 52 50 34M50 52 14 34" {S} stroke-width="3"/>
<path d="M32 18c-6-4-13-5-21-4v24c8-1 15 0 21 4z" fill="{BLUE}" {S}/><path d="M32 18c6-4 13-5 21-4v24c-8-1-15 0-21 4z" fill="{BLUE}" {S}/>
<path d="M32 21c-5-3-10-4-17-3.5v19c7-.5 12 .5 17 3.5zM32 21c5-3 10-4 17-3.5v19c-7-.5-12 .5-17 3.5z" fill="{CREAM}" {S}/>
<path d="M32 21v21" {S}/><circle cx="23.5" cy="29" r="3.2" fill="{GOLD}" {S} stroke-width="1.5"/><circle cx="40.5" cy="29" r="3.2" fill="{GOLD}" {S} stroke-width="1.5"/>''',
"hadith": f'''<rect x="16" y="14" width="32" height="38" rx="3" fill="{CREAM}" {S}/>
<path d="M12 14a4 4 0 0 1 4-4h32a4 4 0 0 1 0 8H16a4 4 0 0 1-4-4zM12 52a4 4 0 0 0 4 4h32a4 4 0 0 0 0-8H16a4 4 0 0 0-4 4z" fill="{GREEN}" {S}/>
<path d="M23 25h18M23 31h18M23 37h12" {S}/><path d="M42 36l2.2 4.6 5 .7-3.6 3.5.9 5L42 47.4 37.5 49.8l.9-5-3.6-3.5 5-.7z" fill="{GOLD}" {S} stroke-width="1.5"/>''',
"qa": f'''<path d="M8 14a5 5 0 0 1 5-5h24a5 5 0 0 1 5 5v14a5 5 0 0 1-5 5H20l-8 7v-7.4A5 5 0 0 1 8 28z" fill="{SKY}" {S}/>
<path d="M22 26a5 5 0 0 1 5-5h24a5 5 0 0 1 5 5v14a5 5 0 0 1-4 4.9V52l-8-7H27a5 5 0 0 1-5-5z" fill="{GOLD}" {S}/>
<path d="M35.5 29a3.5 3.5 0 1 1 5 3.2c-1 .5-1.5 1.3-1.5 2.3v.8" {S}/><circle cx="39" cy="39.5" r="1.4" fill="{INK}"/>''',
"articles": f'''<path d="M14 8h24l10 10v38H14z" fill="{CREAM}" {S}/><path d="M38 8v10h10" fill="{SKY}" {S}/>
<path d="M20 22h12M20 28h18M20 34h14M20 40h10" {S}/>
<path d="M44 30l8 8-14 14-9 1 1-9z" fill="{CORAL}" {S}/><path d="M41 33l8 8" {S}/>''',
"lectures": f'''<rect x="22" y="6" width="20" height="30" rx="10" fill="{BLUE}" {S}/><path d="M22 18h6M22 24h6M36 18h6M36 24h6" stroke="{SKY}" stroke-width="2" stroke-linecap="round"/>
<path d="M15 28a17 17 0 0 0 34 0" {S}/><path d="M32 45v9M23 56h18" {S}/><circle cx="32" cy="14" r="2.5" fill="{GOLD}"/>''',
"dua": f'''<g id="h" transform="translate(-2.5 0) rotate(-6 18 52)">
<path d="M26.5 40 30.6 29.5a2.4 2.4 0 0 1 4.4 1.8L31 44" fill="#f7b98b" {S}/>
<rect x="7.6" y="19" width="4.6" height="20" rx="2.3" fill="#f7b98b" {S}/>
<rect x="12.2" y="14" width="4.6" height="24" rx="2.3" fill="#f7b98b" {S}/>
<rect x="16.8" y="12.5" width="4.6" height="25" rx="2.3" fill="#f7b98b" {S}/>
<rect x="21.4" y="15" width="4.6" height="23" rx="2.3" fill="#f7b98b" {S}/>
<path d="M7.6 30h23.2v9.5c0 4.5-3 7.5-7 7.5h-9.6c-4 0-6.6-3-6.6-7.5z" fill="#f7b98b" {S}/>
<path d="M13 34.5c1.5 3.5 4.5 5.5 8.5 5.8" stroke="{INK}" stroke-width="1.4" stroke-linecap="round"/>
<rect x="10.4" y="47" width="15.2" height="9" rx="2" fill="{GREEN}" {S}/></g>
<use href="#h" transform="translate(64 0) scale(-1 1)"/>
<path d="M32 3.5v6M25 6l1.8 4.4M39 6l-1.8 4.4M19.5 9.5l2 2.2M44.5 9.5l-2 2.2" stroke="{GREEN}" stroke-width="2.2" stroke-linecap="round"/>''',
"prayer-times": f'''<circle cx="32" cy="34" r="22" fill="{SKY}" {S}/><circle cx="32" cy="34" r="16" fill="{WHITE}" {S}/>
<path d="M32 24v10l7 5" {S} stroke-width="2.5"/><circle cx="32" cy="34" r="2" fill="{INK}"/>
<path d="M24 10a8 8 0 0 1 16 0z" fill="{GREEN}" {S}/><path d="M32 2v4" {S}/>''',
"zakat": f'''<ellipse cx="26" cy="46" rx="14" ry="5" fill="{GOLD}" {S}/><path d="M12 46v5c0 2.8 6.3 5 14 5s14-2.2 14-5v-5" fill="{GOLD}" {S}/>
<path d="M12 38v8M40 38v8" {S}/><ellipse cx="26" cy="38" rx="14" ry="5" fill="{GOLD}" {S}/><path d="M12 30v8c0 2.8 6.3 5 14 5s14-2.2 14-5v-8" fill="{GOLD}" {S}/><ellipse cx="26" cy="30" rx="14" ry="5" fill="{GOLD}" {S}/>
<circle cx="46" cy="18" r="12" fill="{GREEN}" {S}/><path d="M48 11a7 7 0 1 0 0 14 8.5 8.5 0 0 1 0-14z" fill="{WHITE}"/>''',
"seerah": f'''<path d="M10 56V36h44v20z" fill="{CREAM}" {S}/><path d="M18 36c0-10 6-16 14-18 8 2 14 8 14 18z" fill="{GREEN}" {S}/>
<path d="M32 18v-8M29 8a3 3 0 0 0 6 0" {S}/><path d="M26 56V46a6 6 0 0 1 12 0v10" fill="{SKY}" {S}/>
<path d="M6 56h52M50 56V24M50 24l-3 4h6z" {S}/>''',
"biography": f'''<rect x="12" y="8" width="40" height="48" rx="4" fill="{SKY}" {S}/>
<path d="M22 8v48" {S}/><path d="M30 22h14M30 28h14M30 34h10" {S}/>
<path d="M37 40l2.4 4.8 5.3.8-3.8 3.7.9 5.2-4.8-2.5-4.8 2.5.9-5.2-3.8-3.7 5.3-.8z" fill="{GOLD}" {S} stroke-width="1.5"/>''',
"library": f'''<path d="M6 56h52" {S}/><rect x="10" y="18" width="9" height="38" fill="{BLUE}" {S}/><rect x="19" y="12" width="9" height="44" fill="{GREEN}" {S}/>
<rect x="28" y="22" width="9" height="34" fill="{GOLD}" {S}/><path d="M40 20l8-2 8 36-8 2z" fill="{CORAL}" {S}/>
<path d="M10 26h9M19 20h9M28 30h9M10 48h9M19 48h9M28 48h9" {S} stroke-width="1.5"/>''',
"search": f'''<circle cx="27" cy="27" r="17" fill="{SKY}" {S}/><circle cx="27" cy="27" r="11" fill="{WHITE}" {S}/>
<path d="M39.5 39.5 54 54" {S} stroke-width="6"/><path d="M21 23a8 8 0 0 1 6-5" {S}/>''',
"names": f'''<circle cx="26" cy="22" r="11" fill="{ROSE}" {S}/><path d="M10 56c0-10 7-17 16-17s16 7 16 17z" fill="{SKY}" {S}/>
<path d="M38 8h16a2 2 0 0 1 2 2v12l-10 6-10-6V10a2 2 0 0 1 2-2z" fill="{GOLD}" {S}/><path d="M42 14h8M42 19h5" {S}/>''',
"salah": f'''<path d="M18 6h28v50H18z" fill="{GREEN}" {S}/><path d="M23 56V22c0-6 4-10 9-12 5 2 9 6 9 12v34" fill="{MINT}" {S}/>
<path d="M18 56h28M14 60h36" {S}/><path d="M23 46h18M23 50h18" {S} stroke-width="1.5"/><path d="M32 18v4" {S}/>''',
"mirath": f'''<path d="M32 8v44M20 56h24M32 14H12M32 14h20" {S} stroke-width="2.5"/>
<path d="M12 14 5 32h14z" fill="{SKY}" {S}/><path d="M5 32a7 4 0 0 0 14 0z" fill="{BLUE}" {S}/>
<path d="M52 14l-7 18h14z" fill="{SKY}" {S}/><path d="M45 32a7 4 0 0 0 14 0z" fill="{GOLD}" {S}/><circle cx="32" cy="8" r="3" fill="{GOLD}" {S}/>''',
"quiz": f'''<path d="M32 6a16 16 0 0 0-9 29v7h18v-7a16 16 0 0 0-9-29z" fill="{GOLD}" {S}/><path d="M24 48h16M26 54h12" {S}/>
<path d="M28 20a4.5 4.5 0 1 1 6.4 4c-1.4.7-2.4 1.6-2.4 3.2v1" {S}/><circle cx="32" cy="33" r="1.4" fill="{INK}"/>''',
"sunnah": f'''<path d="M32 4l8 8h12v12l8 8-8 8v12H40l-8 8-8-8H12V40l-8-8 8-8V12h12z" fill="{MINT}" {S}/>
<path d="M22 44V34c0-6 4.5-10 10-12 5.5 2 10 6 10 12v10z" fill="{GREEN}" {S}/><path d="M32 22v-4" {S}/><path d="M18 44h28" {S}/>''',
"tasbih": f'''<path d="M32 10c-12 0-20 9-20 20s8 18 20 18 20-7 20-18-8-20-20-20z" stroke="{INK}" stroke-width="1.5" stroke-dasharray="0 6.3" fill="none"/>
''' + "".join(f'<circle cx="{32+20*__import__("math").cos(a)}" cy="{29+19*__import__("math").sin(a)}" r="4" fill="{GREEN if i%11 else GOLD}" {S} stroke-width="1.5"/>' for i,a in enumerate([k*2*3.14159/16-1.57 for k in range(16)])) + f'''<path d="M32 48v6" {S}/><path d="M28 54h8l-2 6h-4z" fill="{GOLD}" {S}/>''',
"calendar": f'''<rect x="8" y="12" width="48" height="44" rx="5" fill="{WHITE}" {S}/><path d="M8 17a5 5 0 0 1 5-5h38a5 5 0 0 1 5 5v7H8z" fill="{BLUE}" {S}/>
<path d="M20 6v10M44 6v10" {S} stroke-width="3"/><path d="M36 32a10 10 0 1 0 6 16 12 12 0 0 1-6-16z" fill="{GOLD}" {S}/><path d="M16 32h8M16 40h8M16 48h8" {S}/>''',
"qibla": f'''<circle cx="32" cy="32" r="25" fill="{SKY}" {S}/><circle cx="32" cy="32" r="19" fill="{WHITE}" {S}/>
<path d="M32 13l5 19h-10z" fill="{CORAL}" {S}/><path d="M32 51l-5-19h10z" fill="{SKY}" {S}/>
<rect x="27" y="4" width="10" height="9" fill="{INK}"/><path d="M27 7h10" stroke="{GOLD}" stroke-width="2"/><circle cx="32" cy="32" r="2.5" fill="{INK}"/>''',
"ask": f'''<path d="M8 12a6 6 0 0 1 6-6h36a6 6 0 0 1 6 6v26a6 6 0 0 1-6 6H26l-12 12V44a6 6 0 0 1-6-6z" fill="{GREEN}" {S}/>
<path d="M27 19a5 5 0 1 1 7 4.6c-1.4.6-2 1.6-2 3v1.4" stroke="{WHITE}" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="35" r="2" fill="{WHITE}"/>''',
}
SKYW="#e6f1f8"
WAQT = {
"fajr": f'''<rect width="64" height="64" rx="16" fill="#fdf1dc"/><path d="M14 40a18 18 0 0 1 36 0z" fill="{GOLD}" {S}/>
<path d="M32 12v6M18 18l4 4M46 18l-4 4M10 30h5M49 30h5" stroke="{GOLD}" stroke-width="2.6" stroke-linecap="round"/>
<path d="M8 40h48" {S}/><path d="M14 46h14M34 46h16M20 52h24" stroke="{BLUE}" stroke-width="2.6" stroke-linecap="round"/>''',
"dhuhr": f'''<rect width="64" height="64" rx="16" fill="#fff4cf"/><circle cx="32" cy="30" r="11" fill="{GOLD}" {S}/>
<path d="M32 9v5M32 46v5M11 30h5M48 30h5M17 15l3.5 3.5M47 15l-3.5 3.5M17 45l3.5-3.5M47 45l-3.5-3.5" stroke="{GOLD}" stroke-width="2.6" stroke-linecap="round"/>''',
"asr": f'''<rect width="64" height="64" rx="16" fill="#fde9d4"/><circle cx="26" cy="26" r="10" fill="{GOLD}" {S}/>
<path d="M26 8v4M10 26h4M14 14l3 3M38 14l-3 3" stroke="{GOLD}" stroke-width="2.6" stroke-linecap="round"/>
<path d="M26 50a8 8 0 0 1 1-15.9 10 10 0 0 1 19 2.4A6.8 6.8 0 0 1 46 50z" fill="{WHITE}" {S}/>''',
"maghrib": f'''<rect width="64" height="64" rx="16" fill="#fbd9c9"/><path d="M16 42a16 16 0 0 1 32 0z" fill="{CORAL}" {S}/>
<path d="M8 42h48" {S}/><path d="M14 48h12M32 48h18M20 54h22" stroke="{CORAL}" stroke-width="2.6" stroke-linecap="round"/>
<path d="M32 16v5M19 22l3 3M45 22l-3 3" stroke="{CORAL}" stroke-width="2.6" stroke-linecap="round"/>''',
"isha": f'''<rect width="64" height="64" rx="16" fill="#1d3f60"/><path d="M38 16a17 17 0 1 0 12 28 14 14 0 0 1-12-28z" fill="{GOLD}" {S}/>
<path d="M44 14l1.4 3 3.2.4-2.4 2.2.6 3.2-2.8-1.6-2.8 1.6.6-3.2-2.4-2.2 3.2-.4z" fill="{WHITE}"/><circle cx="18" cy="18" r="1.6" fill="{WHITE}"/><circle cx="50" cy="30" r="1.3" fill="{WHITE}"/>''',
}
os.makedirs("public/icons/waqt", exist_ok=True)
for k, b in WAQT.items():
    open(f"public/icons/waqt/{k}.svg", "w").write(svg(b).replace(f'stroke="{INK}"', 'stroke="#163a52"'))
os.makedirs("public/icons/sections", exist_ok=True)
for k, b in ICONS.items():
    open(f"public/icons/sections/{k}.svg", "w").write(svg(b))
print(len(ICONS), "icons")
