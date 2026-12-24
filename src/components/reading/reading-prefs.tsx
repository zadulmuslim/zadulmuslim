"use client";

import { useEffect, useState } from "react";
import { RotateCcw, X } from "lucide-react";
import { cn, toBnDigits } from "@/lib/utils";

/**
 * Site-wide reading settings for every Arabic passage (hadith, du'a, guides):
 * Arabic size and font, and whether translation and pronunciation show.
 * Applied as CSS variables / classes on <html>, so server-rendered pages follow them.
 */
export interface ReadPrefs { k: number; font: "amiri" | "naskh" | "uthmani"; tr: boolean; pr: boolean }
const KEY = "zm-read-prefs";
const EVENT = "zm-reading-settings";
const DEFAULTS: ReadPrefs = { k: 1, font: "amiri", tr: true, pr: true };
const FONTS: { v: ReadPrefs["font"]; label: string; stack: string }[] = [
  { v: "amiri", label: "আমিরি", stack: '"Amiri", "Scheherazade New", serif' },
  { v: "naskh", label: "নাসখ", stack: '"Noto Naskh Arabic", "Amiri", serif' },
  { v: "uthmani", label: "উসমানী", stack: '"Amiri Quran", "Amiri", serif' },
];

function load(): ReadPrefs {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return DEFAULTS; }
}
function apply(p: ReadPrefs) {
  const h = document.documentElement;
  h.style.setProperty("--ar-k", String(p.k));
  h.style.setProperty("--font-arabic", FONTS.find((f) => f.v === p.font)?.stack ?? FONTS[0]!.stack);
  h.classList.toggle("zm-hide-tr", !p.tr);
  h.classList.toggle("zm-hide-pr", !p.pr);
}

/** Opens the settings sheet from anywhere. */
export const openReadingSettings = () => window.dispatchEvent(new Event(EVENT));

/** Mounted once in the site layout: applies saved settings and hosts the sheet. */
export function ReadingPrefs() {
  const [p, setP] = useState<ReadPrefs>(DEFAULTS);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const saved = load();
    setP(saved);
    apply(saved);
    const onOpen = () => setOpen(true);
    window.addEventListener(EVENT, onOpen);
    return () => window.removeEventListener(EVENT, onOpen);
  }, []);
  function update(patch: Partial<ReadPrefs>) {
    const next = { ...p, ...patch };
    setP(next);
    apply(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  }
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[#0b2233]/55 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div role="dialog" aria-modal="true" aria-labelledby="rp-title" className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.12)] sm:rounded-3xl">
        <div className="flex items-center justify-between">
          <h2 id="rp-title" className="text-xl font-bold text-[#0d3550]">পড়ার সেটিং</h2>
          <button type="button" onClick={() => setOpen(false)} aria-label="বন্ধ করুন" className="grid size-9 place-items-center rounded-full hover:bg-muted"><X className="size-5" /></button>
        </div>
        <p lang="ar" dir="rtl" className="mt-4 rounded-xl bg-[#f4f8fa] px-4 py-3 text-center font-arabic text-[length:calc(26px*var(--ar-k,1))] leading-[2] text-[#0d3550]">إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ</p>

        <label className="mt-5 block text-[15px] font-semibold text-[#0d3550]" htmlFor="rp-size">আরবি লেখার আকার: {toBnDigits(Math.round(p.k * 100))}%</label>
        <input id="rp-size" type="range" min={0.8} max={1.6} step={0.05} value={p.k} onChange={(e) => update({ k: Number(e.target.value) })} className="mt-2 w-full accent-[#0b5f8a]" />

        <p className="mt-5 text-[15px] font-semibold text-[#0d3550]">আরবি ফন্ট</p>
        <div role="radiogroup" aria-label="আরবি ফন্ট" className="mt-2 grid grid-cols-3 gap-2">
          {FONTS.map((f) => (
            <button key={f.v} type="button" role="radio" aria-checked={p.font === f.v} onClick={() => update({ font: f.v })}
              className={cn("rounded-xl border px-2 py-2.5 text-center", p.font === f.v ? "border-primary bg-[#e7f3fa] text-primary" : "hover:border-primary/50")}>
              <span lang="ar" className="block text-[20px] leading-tight" style={{ fontFamily: f.stack }}>بِسْمِ اللَّهِ</span>
              <span className="mt-1 block text-[13px] font-semibold">{f.label}</span>
            </button>
          ))}
        </div>

        {([["tr", "বাংলা অনুবাদ দেখান"], ["pr", "বাংলা উচ্চারণ দেখান"]] as const).map(([k, label]) => (
          <label key={k} className="mt-4 flex items-center justify-between gap-3 text-[15px] font-semibold text-[#0d3550]">
            {label}
            <input type="checkbox" checked={p[k]} onChange={(e) => update({ [k]: e.target.checked })} className="size-5 accent-[#0b5f8a]" />
          </label>
        ))}

        <div className="mt-6 flex gap-2">
          <button type="button" onClick={() => update(DEFAULTS)} className="inline-flex h-11 items-center gap-1.5 rounded-xl border px-4 text-[15px] font-semibold text-[#0d3550] hover:border-primary"><RotateCcw className="size-4" aria-hidden />আগের মতো</button>
          <button type="button" onClick={() => setOpen(false)} className="h-11 flex-1 rounded-xl bg-primary text-[15px] font-semibold text-white">ঠিক আছে</button>
        </div>
        <p className="mt-3 text-center text-[13px] text-muted-foreground">এই সেটিং হাদীস, দু'আ ও শিক্ষা অংশের সব আরবিতে কাজ করে।</p>
      </div>
    </div>
  );
}
