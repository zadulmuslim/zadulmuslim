"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { MapPin } from "lucide-react";
import { DISTRICTS, type District } from "@/data/districts";
import { bnDate, computeDay, dhakaYmd, formatTime, PRAYER_LABEL, waqts } from "@/lib/prayer";
import { hijriBn } from "@/lib/hijri";
import { banglaDate } from "@/lib/bangla-date";
import { cn, toBnDigits } from "@/lib/utils";

const STORE = "zm-district";
const DIVISIONS = [...new Set(DISTRICTS.map((d) => d.division))];
const OF: Record<string, string> = { fajr: "ফজরের", dhuhr: "যোহরের", asr: "আসরের", maghrib: "মাগরিবের", isha: "ইশার" };
const DHAKA = DISTRICTS.find((d) => d.slug === "dhaka")!;

function left(ms: number) {
  const m = Math.max(0, Math.ceil(ms / 60_000));
  const h = Math.floor(m / 60);
  return h ? `${toBnDigits(h)} ঘণ্টা ${toBnDigits(m % 60)} মিনিট` : `${toBnDigits(m)} মিনিট`;
}

/** Home hero card: today in three calendars, the next prayer with a countdown, and all five waqts. */
export function PrayerNow() {
  const [district, setDistrict] = useState<District>(DHAKA);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    try {
      const found = DISTRICTS.find((d) => d.slug === localStorage.getItem(STORE));
      if (found) setDistrict(found);
    } catch {}
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 20_000);
    return () => clearInterval(t);
  }, []);

  const day = useMemo(() => {
    if (!now) return null;
    const [y, m, d] = dhakaYmd(now);
    const t = computeDay(district.lat, district.lng, y, m, d);
    const list = waqts(t);
    const current = list.find((w) => now >= w.start && now <= w.end) ?? null;
    const next = list.find((w) => w.start > now) ?? null;
    const tomorrowFajr = !next ? t.nextFajr : null;
    return { list, current, next, tomorrowFajr };
  }, [now, district]);

  function choose(slug: string) {
    const d = DISTRICTS.find((x) => x.slug === slug);
    if (!d) return;
    setDistrict(d);
    try { localStorage.setItem(STORE, d.slug); } catch {}
  }

  const nextLabel = day?.next ? PRAYER_LABEL[day.next.key] : "ফজর";
  const nextAt = day?.next?.start ?? day?.tomorrowFajr ?? null;

  return (
    <section aria-label="আজকের তারিখ ও নামাজের সময়" className="overflow-hidden rounded-2xl bg-card text-foreground shadow-[0_12px_40px_-12px_rgba(6,40,60,.45)]">
      <div className="flex items-start justify-between gap-3 border-b px-4 pb-3 pt-4 sm:px-5">
        <div className="min-w-0">
          <p className="text-lg font-bold leading-tight text-[#0d3550]">{now ? hijriBn(now) : "\u00a0"}</p>
          <p className="mt-1 text-[13px] leading-snug text-muted-foreground">
            {now ? <>{bnDate(now)}<span className="mx-1.5 text-border">|</span>{banglaDate(now)}</> : "\u00a0"}
          </p>
        </div>
        <label className="relative flex shrink-0 items-center gap-1 rounded-full bg-secondary py-1.5 pl-2.5 pr-3 text-[13px] font-semibold text-primary">
          <MapPin className="size-3.5" aria-hidden />
          <span>{district.bn}</span>
          <select
            value={district.slug}
            onChange={(e) => choose(e.target.value)}
            aria-label="জেলা বেছে নিন"
            className="absolute inset-0 cursor-pointer opacity-0"
          >
            {DIVISIONS.map((div) => (
              <optgroup key={div} label={`${div} বিভাগ`}>
                {DISTRICTS.filter((d) => d.division === div).map((d) => <option key={d.slug} value={d.slug}>{d.bn}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
      </div>

      <div className="flex items-end justify-between gap-3 px-4 pt-3 sm:px-5">
        <div>
          <p className="text-[13px] text-muted-foreground">{day?.current ? `এখন ${OF[day.current.key]} ওয়াক্ত চলছে, পরবর্তী` : "পরবর্তী নামাজ"}</p>
          <p className="mt-0.5 text-2xl font-bold text-primary">
            {nextLabel} <span className="tabular-nums">{nextAt ? formatTime(nextAt, false) : ""}</span>
          </p>
        </div>
        <p className="pb-1 text-right text-[13px] leading-tight">
          <span className="block text-muted-foreground">বাকি</span>
          <span className="font-semibold tabular-nums">{now && nextAt ? left(nextAt.getTime() - now.getTime()) : "\u00a0"}</span>
        </p>
      </div>

      <ol className="grid grid-cols-5 gap-1.5 px-3 pb-3 pt-3 sm:px-4">
        {(day?.list ?? (["fajr", "dhuhr", "asr", "maghrib", "isha"] as const).map((key) => ({ key, start: null }))).map((w) => {
          const active = day?.current?.key === w.key;
          const isNext = !day?.current && (day?.next?.key ?? "fajr") === w.key;
          return (
            <li
              key={w.key}
              className={cn(
                "rounded-xl px-1 py-2 text-center",
                active ? "bg-primary text-white" : isNext ? "bg-[#fbf3e2] text-[#7a520f] ring-1 ring-[#ecd6a6]" : "bg-secondary/70",
              )}
            >
              <span className={cn("block text-[12px]", active ? "text-white/85" : "text-muted-foreground", isNext && "text-[#8a5f14]")}>{PRAYER_LABEL[w.key]}</span>
              <span className="mt-0.5 block text-[15px] font-semibold tabular-nums">{w.start ? formatTime(w.start, false) : "–"}</span>
            </li>
          );
        })}
      </ol>
      <Link href={`/prayer-times?district=${district.slug}`} className="block border-t py-2.5 text-center text-[13px] font-semibold text-primary hover:bg-secondary">
        পুরো দিনের সময়সূচি, নিষিদ্ধ সময় ও মাসিক ক্যালেন্ডার
      </Link>
    </section>
  );
}
