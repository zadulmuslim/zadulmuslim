"use client";
import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { cn, toBnDigits } from "@/lib/utils";

const DHIKR = [
  { ar: "سُبْحَانَ اللّٰهِ", bn: "সুবহানাল্লাহ", mean: "আল্লাহ পবিত্র" },
  { ar: "اَلْحَمْدُ لِلّٰهِ", bn: "আলহামদুলিল্লাহ", mean: "সব প্রশংসা আল্লাহর" },
  { ar: "اَللّٰهُ أَكْبَرُ", bn: "আল্লাহু আকবার", mean: "আল্লাহ সবচেয়ে বড়" },
  { ar: "لَا إِلٰهَ إِلَّا اللّٰهُ", bn: "লা ইলাহা ইল্লাল্লাহ", mean: "আল্লাহ ছাড়া কোনো ইলাহ নেই" },
  { ar: "أَسْتَغْفِرُ اللّٰهَ", bn: "আস্তাগফিরুল্লাহ", mean: "আমি আল্লাহর কাছে ক্ষমা চাই" },
  { ar: "سُبْحَانَ اللّٰهِ وَبِحَمْدِهِ", bn: "সুবহানাল্লাহি ওয়া বিহামদিহী", mean: "আল্লাহর পবিত্রতা ও প্রশংসা" },
];
const KEY = "zm-tasbih";
const TARGETS = [33, 100, 0];

/** Tasbih counter: pick a dhikr, tap to count, with a target and vibration on completion. Saved on this device. */
export function Tasbih({ compact = false }: { compact?: boolean }) {
  const [i, setI] = useState(0);
  const [n, setN] = useState(0);
  const [target, setTarget] = useState(33);
  const [total, setTotal] = useState(0);
  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem(KEY) ?? "{}"); setI(s.i ?? 0); setN(s.n ?? 0); setTarget(s.target ?? 33); setTotal(s.total ?? 0); } catch {}
  }, []);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify({ i, n, target, total })); } catch {} }, [i, n, target, total]);

  function tap() {
    const next = n + 1;
    setN(next); setTotal((t) => t + 1);
    if (target && next % target === 0) navigator.vibrate?.([60, 40, 60]); else navigator.vibrate?.(12);
  }
  const d = DHIKR[i]!;
  const progress = target ? ((n % target) || (n && n % target === 0 ? target : 0)) / target : 0;

  return (
    <div className={cn("surface overflow-hidden", compact ? "" : "mx-auto max-w-md")}>
      <div className="flex gap-1.5 overflow-x-auto border-b px-3 py-2.5 [scrollbar-width:none]">
        {DHIKR.map((x, k) => (
          <button key={k} type="button" onClick={() => { setI(k); setN(0); }} className={cn("shrink-0 rounded-full px-3 py-1 text-[13px] font-semibold", k === i ? "bg-primary text-white" : "bg-secondary text-[#0d3550]")}>{x.bn}</button>
        ))}
      </div>
      <div className="flex flex-col items-center px-4 py-5 text-center">
        <p lang="ar" dir="rtl" className="font-arabic text-[28px] leading-normal text-[#0d3550]">{d.ar}</p>
        <p className="text-sm text-muted-foreground">{d.mean}</p>
        <button type="button" onClick={tap} aria-label={`গণনা করুন, এখন ${n}`} className="relative mt-4 grid size-40 place-items-center rounded-full bg-gradient-to-br from-[#0f6c9c] to-[#0d3550] text-white shadow-[0_2px_12px_rgba(0,0,0,0.12)] active:scale-95 sm:size-44">
          <svg viewBox="0 0 100 100" className="absolute inset-0 size-full -rotate-90" aria-hidden>
            <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(255,255,255,.15)" strokeWidth="4" />
            <circle cx="50" cy="50" r="46" fill="none" stroke="#e6b740" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${progress * 289} 289`} />
          </svg>
          <span><span className="block text-5xl font-bold tabular-nums">{toBnDigits(n)}</span><span className="text-xs text-white/75">{target ? `লক্ষ্য ${toBnDigits(target)}` : "চাপ দিন"}</span></span>
        </button>
        <div className="mt-4 flex items-center gap-2">
          {TARGETS.map((t) => <button key={t} type="button" onClick={() => setTarget(t)} className={cn("rounded-full border px-3 py-1 text-xs font-semibold", target === t ? "border-primary bg-[#e7f3fa] text-primary" : "")}>{t ? toBnDigits(t) : "সীমাহীন"}</button>)}
          <button type="button" onClick={() => setN(0)} aria-label="শূন্য থেকে শুরু" className="grid size-8 place-items-center rounded-full border hover:border-primary"><RotateCcw className="size-4" /></button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">এই ডিভাইসে মোট: {toBnDigits(total)} বার</p>
      </div>
    </div>
  );
}
