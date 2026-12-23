"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BookmarkCheck, BookOpenText, Languages, Mic, Search, History } from "lucide-react";
import { cn, toBnDigits } from "@/lib/utils";
import { MicButton } from "@/components/search/mic-button";

interface S { number: number; name_ar: string; name_bn: string; name_translit: string; meaning_bn: string; revelation: "meccan" | "medinan"; ayah_count: number }

export type QuranMode = "translation" | "tilawat" | "test";
export const MODE_KEY = "zm-quran-mode";
export const LAST_KEY = "zm-quran-last";
const MODES: { v: QuranMode; label: string; icon: typeof Languages }[] = [
  { v: "translation", label: "অনুবাদ", icon: Languages },
  { v: "tilawat", label: "তেলাওয়াত", icon: BookOpenText },
  { v: "test", label: "যাচাই", icon: Mic },
];

const norm = (s: string) => s.toLowerCase().replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6)).replace(/[-'’\s]/g, "");

/** Kaaba for Makki surahs, a dome for Madani ones. */
function RevelationIcon({ type }: { type: S["revelation"] }) {
  return type === "meccan" ? (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden><path d="M4 8l8-3 8 3v10l-8 3-8-3z" fill="#2b3a46" /><path d="M4 10.5l8 3 8-3" stroke="#e6b740" strokeWidth="1.6" fill="none" /></svg>
  ) : (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden><path d="M5 19c0-5 3-8 7-9.5 4 1.5 7 4.5 7 9.5z" fill="#2f7d5b" /><path d="M12 9.5V6" stroke="#2f7d5b" strokeWidth="1.6" /><path d="M4 19h16" stroke="#2b3a46" strokeWidth="1.6" /></svg>
  );
}

export function SurahList({ surahs }: { surahs: S[] }) {
  const [q, setQ] = useState("");
  const [type, setType] = useState<"all" | "meccan" | "medinan">("all");
  const [mode, setMode] = useState<QuranMode>("translation");
  const [last, setLast] = useState<{ s: number; a: number } | null>(null);
  const [marks, setMarks] = useState<string[]>([]);

  useEffect(() => {
    try {
      const m = localStorage.getItem(MODE_KEY) as QuranMode | null;
      if (m && MODES.some((x) => x.v === m)) setMode(m);
      const l = JSON.parse(localStorage.getItem(LAST_KEY) ?? "null");
      if (l?.s) setLast(l);
      setMarks(JSON.parse(localStorage.getItem("zm-quran-bookmarks") ?? "[]"));
    } catch {}
  }, []);
  function pick(m: QuranMode) {
    setMode(m);
    try { localStorage.setItem(MODE_KEY, m); } catch {}
  }
  const href = (n: number, a?: number) => `/quran/${n}${mode !== "translation" ? `?mode=${mode}` : ""}${a ? `#a-${a}` : ""}`;

  const list = useMemo(() => {
    const n = norm(q);
    return surahs.filter((s) => (type === "all" || s.revelation === type) && (!n || String(s.number) === n || norm(`${s.name_bn}${s.name_translit}${s.meaning_bn}${s.name_ar}`).includes(n)));
  }, [q, type, surahs]);
  const lastSurah = last ? surahs.find((s) => s.number === last.s) : null;

  return (
    <div>
      {lastSurah && last && (
        <Link href={href(lastSurah.number, last.a)} className="mb-4 flex items-center gap-3 rounded-2xl border border-[#cfe3ef] bg-[#f1f8fc] p-3.5 hover:border-primary/40">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-white"><History className="size-5" aria-hidden /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs text-muted-foreground">যেখানে শেষ পড়েছিলেন</span>
            <span className="block truncate font-bold text-[#0d3550]">সূরা {lastSurah.name_bn}, আয়াত {toBnDigits(last.a)}</span>
          </span>
          <span className="text-sm font-semibold text-primary">পড়া চালিয়ে যান</span>
        </Link>
      )}

      {marks.length > 0 && (
        <div className="mb-4 rounded-2xl border bg-white p-3.5">
          <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-[#0d3550]"><BookmarkCheck className="size-4 text-primary" aria-hidden />বুকমার্ক করা আয়াত</p>
          <ul className="flex flex-wrap gap-1.5">
            {marks.slice(-20).reverse().map((m) => {
              const [sn, an] = m.split(":").map(Number) as [number, number];
              const su = surahs.find((x) => x.number === sn);
              return su ? <li key={m}><Link href={href(sn, an)} className="block rounded-full bg-[#e7f3fa] px-3 py-1 text-sm font-semibold text-primary hover:bg-[#d8ecf7]">{su.name_bn} {toBnDigits(sn)}:{toBnDigits(an)}</Link></li> : null;
            })}
          </ul>
        </div>
      )}

      <label className="flex h-12 w-full items-center gap-2 rounded-full border bg-white px-4 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10">
        <Search className="size-4 text-primary" aria-hidden />
        <span className="sr-only">সূরা খুঁজুন</span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="সূরার নাম বা নম্বর লিখুন" className="h-full min-w-0 flex-1 bg-transparent text-[15px] focus:outline-none" />
        <MicButton onText={setQ} />
      </label>

      <p className="mb-2 mt-5 text-sm text-muted-foreground">সূরা যেভাবে খুলবে</p>
      <div role="radiogroup" aria-label="সূরা যেভাবে খুলবে" className="grid grid-cols-3 gap-1 rounded-full border bg-white p-1">
        {MODES.map((m) => (
          <button key={m.v} type="button" role="radio" aria-checked={mode === m.v} onClick={() => pick(m.v)}
            className={cn("flex h-11 items-center justify-center gap-1.5 rounded-full text-[15px] font-semibold transition-colors", mode === m.v ? "bg-primary text-white" : "text-[#0d3550] hover:bg-secondary")}>
            <m.icon className="size-4" aria-hidden />{m.label}
          </button>
        ))}
      </div>

      <div className="mt-4 flex gap-1.5" role="group" aria-label="অবতরণস্থল">
        {([["all", "সব সূরা"], ["meccan", "মাক্কী"], ["medinan", "মাদানী"]] as const).map(([v, l]) => (
          <button key={v} type="button" onClick={() => setType(v)} aria-pressed={type === v} className={cn("h-9 rounded-full border px-4 text-sm font-semibold", type === v ? "border-primary bg-[#e7f3fa] text-primary" : "bg-white hover:border-primary")}>{l}</button>
        ))}
      </div>

      {list.length === 0 ? (
        <p className="mt-4 rounded-2xl border bg-white px-4 py-10 text-center text-sm text-muted-foreground">এই নামে কোনো সূরা পাওয়া যায়নি।</p>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((s) => (
            <li key={s.number}>
              <Link href={href(s.number)} className="group flex items-center gap-4 rounded-2xl border border-[#e1ebf2] bg-white p-4 transition-shadow hover:border-primary/30 hover:shadow-[0_12px_30px_-20px_rgba(11,95,138,.6)]">
                <span className="grid size-11 shrink-0 rotate-45 place-items-center rounded-xl bg-[#e7f3fa] transition-colors group-hover:bg-primary">
                  <span className="-rotate-45 text-sm font-bold text-primary group-hover:text-white">{toBnDigits(s.number)}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[17px] font-bold text-[#0d3550]">{s.name_bn}</span>
                  <span className="block truncate text-sm text-muted-foreground">{s.meaning_bn}</span>
                </span>
                <span className="shrink-0 text-right">
                  <span lang="ar" dir="rtl" className="block font-quran text-[22px] leading-tight text-[#0d3550]">{s.name_ar}</span>
                  <span className="mt-1 flex items-center justify-end gap-1 text-xs text-muted-foreground">
                    <RevelationIcon type={s.revelation} />{s.revelation === "meccan" ? "মাক্কী" : "মাদানী"} · {toBnDigits(s.ayah_count)} আয়াত
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
