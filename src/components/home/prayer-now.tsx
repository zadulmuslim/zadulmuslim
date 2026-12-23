"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, MapPin, MoonStar } from "lucide-react";
import { DISTRICTS, type District } from "@/data/districts";
import { bnDate, computeDay, dhakaYmd, PRAYER_LABEL, waqts, TZ } from "@/lib/prayer";
import { hijriBn } from "@/lib/hijri";
import { banglaDate } from "@/lib/bangla-date";
import { cn, toBnDigits } from "@/lib/utils";

const STORE = "zm-district";
const DIVISIONS = [...new Set(DISTRICTS.map((d) => d.division))];
const DHAKA = DISTRICTS.find((d) => d.slug === "dhaka")!;
const KEYS = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const;

/** "০৫:১৭" in 12-hour Bangladesh time. */
function hhmm(d: Date) {
  const [h, m] = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d).split(":").map(Number) as [number, number];
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return toBnDigits(`${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
}
function clock(ms: number) {
  const t = Math.max(0, Math.floor(ms / 1000));
  const p = (n: number) => String(n).padStart(2, "0");
  return toBnDigits(`${p(Math.floor(t / 3600))}:${p(Math.floor((t % 3600) / 60))}:${p(t % 60)}`);
}

/** Home hero card: today's dates, the current or next waqt with a live countdown, and all five times. */
export function PrayerNow({ className }: { className?: string }) {
  const [district, setDistrict] = useState<District>(DHAKA);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    try {
      const found = DISTRICTS.find((d) => d.slug === localStorage.getItem(STORE));
      if (found) setDistrict(found);
    } catch {}
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const [y, m, d] = now ? dhakaYmd(now) : [0, 0, 0];
  const list = useMemo(() => (now ? waqts(computeDay(district.lat, district.lng, y, m, d)) : null), [district, y, m, d, now === null]); // eslint-disable-line react-hooks/exhaustive-deps

  const state = useMemo(() => {
    if (!now || !list) return null;
    const current = list.find((w) => now >= w.start && now <= w.end);
    if (current) {
      const span = current.end.getTime() - current.start.getTime();
      return { w: current, running: true, left: current.end.getTime() - now.getTime(), progress: (now.getTime() - current.start.getTime()) / span };
    }
    const idx = list.findIndex((w) => w.start > now);
    if (idx >= 0) {
      const w = list[idx]!;
      const from = idx > 0 ? list[idx - 1]!.end : new Date(w.start.getTime() - 6 * 3_600_000);
      const span = w.start.getTime() - from.getTime();
      return { w, running: false, left: w.start.getTime() - now.getTime(), progress: Math.min(1, Math.max(0, (now.getTime() - from.getTime()) / span)) };
    }
    // After isha ends: tomorrow's fajr.
    const [ty, tm, td] = dhakaYmd(new Date(now.getTime() + 86_400_000));
    const w = waqts(computeDay(district.lat, district.lng, ty, tm, td))[0]!;
    return { w, running: false, left: w.start.getTime() - now.getTime(), progress: 0.5 };
  }, [now, list, district]);

  function choose(slug: string) {
    const found = DISTRICTS.find((x) => x.slug === slug);
    if (!found) return;
    setDistrict(found);
    try { localStorage.setItem(STORE, found.slug); } catch {}
  }

  const key = state?.w.key ?? "fajr";

  return (
    <section aria-label="আজকের তারিখ ও নামাজের সময়" className={cn("overflow-hidden rounded-[22px] border border-[#dbe7ef] bg-white text-left shadow-[0_18px_50px_-24px_rgba(11,95,138,.45)]", className)}>
      {/* Dates and location */}
      <div className="flex items-center gap-3 border-b border-[#e6eef4] px-4 py-3.5 sm:px-5">
        <span className="hidden size-11 shrink-0 place-items-center rounded-xl border min-[400px]:grid border-[#e3ebf1] bg-white text-primary shadow-sm">
          <MoonStar className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[16px] font-bold leading-tight text-primary sm:text-[17px]">{now ? hijriBn(now) : "\u00a0"}</p>
          <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground">{now ? bnDate(now) : "\u00a0"}</p>
          <p className="truncate text-[12.5px] text-muted-foreground">{now ? banglaDate(now) : "\u00a0"}</p>
        </div>
        <label className="relative flex shrink-0 items-center gap-2 rounded-full border border-[#dbe7ef] bg-white py-1.5 pl-1.5 pr-2.5 hover:border-primary/40">
          <span className="grid size-8 place-items-center rounded-full bg-primary text-white"><MapPin className="size-4" aria-hidden /></span>
          <span className="leading-tight">
            <span className="hidden text-[10.5px] text-muted-foreground min-[400px]:block">আপনার লোকেশন</span>
            <span className="block text-[13.5px] font-bold">{district.bn}</span>
          </span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <select value={district.slug} onChange={(e) => choose(e.target.value)} aria-label="জেলা বেছে নিন" className="absolute inset-0 cursor-pointer opacity-0">
            {DIVISIONS.map((div) => (
              <optgroup key={div} label={`${div} বিভাগ`}>
                {DISTRICTS.filter((x) => x.division === div).map((x) => <option key={x.slug} value={x.slug}>{x.bn}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
      </div>

      {/* Current or next waqt */}
      <div className="px-4 pb-4 pt-4 sm:px-5">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/icons/waqt/${key}.svg`} alt="" width={56} height={56} className="size-14 shrink-0 rounded-2xl ring-1 ring-black/5" />
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-semibold text-primary">{state?.running ? "চলমান ওয়াক্ত" : "পরবর্তী ওয়াক্ত"}</p>
            <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
              <span className="text-2xl font-bold leading-tight text-[#0d3550]">{PRAYER_LABEL[key]}</span>
              <span className="text-[13.5px] tabular-nums text-muted-foreground">{state ? `${hhmm(state.w.start)} – ${hhmm(state.w.end)}` : ""}</span>
            </p>
          </div>
          <Link href={`/prayer-times?district=${district.slug}`} className="shrink-0 text-right">
            <span className="block text-[26px] font-bold leading-none tabular-nums text-[#0d3550] sm:text-[28px]">{state ? clock(state.left) : "\u00a0"}</span>
            <span className="mt-1.5 inline-flex items-center text-[12.5px] font-medium text-primary">
              {state?.running ? "শেষ হতে বাকি" : "শুরু হতে বাকি"}<ChevronRight className="size-3.5" aria-hidden />
            </span>
          </Link>
        </div>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#e3eef5]" role="progressbar" aria-label="ওয়াক্তের অগ্রগতি" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((state?.progress ?? 0) * 100)}>
          <div className="h-full rounded-full bg-gradient-to-r from-[#1a78ad] to-[#e6b740] transition-[width] duration-1000" style={{ width: `${(state?.progress ?? 0) * 100}%` }} />
        </div>
      </div>

      {/* Five times */}
      <ol className="grid grid-cols-5 divide-x divide-[#e6eef4] border-t border-[#e6eef4]">
        {KEYS.map((k) => {
          const w = list?.find((x) => x.key === k);
          const on = key === k;
          return (
            <li key={k} className={cn("py-3 text-center", on && "bg-[#eef6fb]")}>
              <span className={cn("block text-[13px]", on ? "font-bold text-primary" : "text-muted-foreground")}>{PRAYER_LABEL[k]}</span>
              <span className={cn("mt-0.5 block text-[14px] tabular-nums", on ? "font-bold text-[#0d3550]" : "text-foreground/75")}>{w ? hhmm(w.start) : "–"}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
