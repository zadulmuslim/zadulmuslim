"use client";
import { useDialog } from "@/components/ui/dialogs";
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
  { ar: "سُبْحَانَ اللّٰهِ وَبِحَمْدِهِ، سُبْحَانَ اللّٰهِ الْعَظِيمِ", bn: "সুবহানাল্লাহি ওয়া বিহামদিহী, সুবহানাল্লাহিল আযীম", mean: "দুটি বাক্য, জিহ্বায় হালকা, মিযানে ভারী (সহীহ বুখারী ৬৪০৬)" },
  { ar: "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللّٰهِ", bn: "লা হাওলা ওয়া লা কুওয়াতা ইল্লা বিল্লাহ", mean: "জান্নাতের ধনভাণ্ডারগুলোর একটি (সহীহ বুখারী ৬৩৮৪)" },
  { ar: "اَللّٰهُمَّ صَلِّ عَلٰى مُحَمَّدٍ", bn: "আল্লাহুম্মা সাল্লি আলা মুহাম্মাদ", mean: "একবার দরূদে আল্লাহ দশটি রহমত দেন (সহীহ মুসলিম ৪০৮)" },
  { ar: "حَسْبُنَا اللّٰهُ وَنِعْمَ الْوَكِيلُ", bn: "হাসবুনাল্লাহু ওয়া নিমাল ওয়াকীল", mean: "আল্লাহই আমাদের জন্য যথেষ্ট, তিনি উত্তম কর্মবিধায়ক (সূরা আলে ইমরান ১৭৩)" },
];
const KEY = "zm-tasbih";
const TARGETS = [33, 100, 0];

/** Tasbih counter: pick a dhikr, tap to count, with a target and vibration on completion. Saved on this device. */
export function Tasbih({ compact = false }: { compact?: boolean }) {
  const [i, setI] = useState(0);
  const [n, setN] = useState(0);
  const dialog = useDialog();
  const [target, setTarget] = useState(33);
  const [total, setTotal] = useState(0);
  const [days, setDays] = useState<Record<string, number>>({});
  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem(KEY) ?? "{}"); setI(Math.min(s.i ?? 0, DHIKR.length - 1)); setN(s.n ?? 0); setTarget(s.target ?? 33); setTotal(s.total ?? 0); setDays(s.days ?? {}); } catch {}
  }, []);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify({ i, n, target, total, days })); } catch {} }, [i, n, target, total, days]);
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  const week = Array.from({ length: 7 }, (_, k) => { const d = new Date(); d.setDate(d.getDate() - (6 - k)); return { label: new Intl.DateTimeFormat("bn-BD", { weekday: "narrow" }).format(d), n: days[dayKey(d)] ?? 0 }; });
  const maxDay = Math.max(1, ...week.map((w) => w.n));
  let streak = 0;
  for (let k = 0; k < 365; k++) { const d = new Date(); d.setDate(d.getDate() - k); if (days[dayKey(d)]) streak++; else if (k > 0) break; }

  function tap() {
    const next = n + 1;
    setN(next); setTotal((t) => t + 1);
    setDays((ds) => {
      const k = dayKey();
      const kept = Object.fromEntries(Object.entries(ds).slice(-60));
      return { ...kept, [k]: (kept[k] ?? 0) + 1 };
    });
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
          <button type="button" onClick={async () => { if (n === 0 || (await dialog.confirm({ title: "গণনা শূন্য করবেন?", message: `এখনকার ${toBnDigits(n)} গণনা মুছে শূন্য থেকে শুরু হবে।`, tone: "danger", confirmText: "শূন্য করুন", cancelText: "না" }))) setN(0); }} aria-label="শূন্য থেকে শুরু" className="grid size-8 place-items-center rounded-full border hover:border-primary"><RotateCcw className="size-4" /></button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">এই ডিভাইসে মোট: {toBnDigits(total)} বার · আজ {toBnDigits(days[dayKey()] ?? 0)} বার{streak > 1 ? ` · টানা ${toBnDigits(streak)} দিন` : ""}</p>
        {!compact && (
          <div className="mt-5 w-full">
            <p className="mb-2 text-left text-[13px] font-semibold text-[#0d3550]">গত ৭ দিন</p>
            <div className="flex h-24 items-end gap-2">
              {week.map((w, k) => (
                <div key={k} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-[10.5px] tabular-nums text-muted-foreground">{w.n ? toBnDigits(w.n) : ""}</span>
                  <div className={cn("w-full rounded-t-md", k === 6 ? "bg-primary" : "bg-[#b9d6e6]")} style={{ height: `${Math.max(4, (w.n / maxDay) * 64)}px` }} />
                  <span className="text-[11px] text-muted-foreground">{w.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
