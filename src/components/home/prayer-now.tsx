"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, MapPin, MoonStar } from "lucide-react";
import { DEFAULT_PLACE, loadPlace, savePlace, type Place } from "@/data/locations";
import { computeDay, PRAYER_LABEL, waqts, ymdIn } from "@/lib/prayer";
import { hijriBn } from "@/lib/hijri";
import { LocationPicker } from "./location-picker";
import { cn, toBnDigits } from "@/lib/utils";

const KEYS = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const;

/** "০৫:১৭" in 12-hour Bangladesh time. */
function hhmm(d: Date, tz: string) {
  const [h, m] = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d).split(":").map(Number) as [number, number];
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
  const [place, setPlace] = useState<Place>(DEFAULT_PLACE);
  const [now, setNow] = useState<Date | null>(null);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    setPlace(loadPlace());
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    const onPlace = (e: Event) => setPlace((e as CustomEvent<Place>).detail);
    window.addEventListener("zm:place", onPlace);
    return () => { clearInterval(t); window.removeEventListener("zm:place", onPlace); };
  }, []);

  const tz = place.tz;
  const [y, m, d] = now ? ymdIn(now, tz) : [0, 0, 0];
  const list = useMemo(() => (now ? waqts(computeDay(place.lat, place.lng, y, m, d, place.method)) : null), [place, y, m, d, now === null]); // eslint-disable-line react-hooks/exhaustive-deps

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
    const [ty, tm, td] = ymdIn(new Date(now.getTime() + 86_400_000), tz);
    const w = waqts(computeDay(place.lat, place.lng, ty, tm, td, place.method))[0]!;
    return { w, running: false, left: w.start.getTime() - now.getTime(), progress: 0.5 };
  }, [now, list, place, tz]);

  const greg = now ? new Intl.DateTimeFormat("bn-BD", { timeZone: tz, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(now) : "";
  const hijri = now ? hijriBn(now, tz, place.id.startsWith("bd/") || (place.id === "gps" && tz === "Asia/Dhaka") ? undefined : 0) : "";

  const key = state?.w.key ?? "fajr";

  return (
    <section aria-label="আজকের তারিখ ও নামাজের সময়" className={cn("overflow-hidden rounded-[22px] border border-[#dbe7ef] bg-white text-left shadow-[0_1px_2px_rgba(0,0,0,0.1)]", className)}>
      {/* Dates and location */}
      <div className="flex items-center gap-3 border-b border-[#e6eef4] px-4 py-3.5 sm:px-5">
        <span className="hidden size-11 shrink-0 place-items-center rounded-xl border min-[400px]:grid border-[#e3ebf1] bg-white text-primary shadow-[0_1px_2px_rgba(0,0,0,0.1)]">
          <MoonStar className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[16px] font-bold leading-tight text-primary sm:text-[17px]">{hijri || "\u00a0"}</p>
          <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground">{greg || "\u00a0"}</p>
        </div>
        <button type="button" onClick={() => setPicking(true)} aria-haspopup="dialog"
          className="flex max-w-[48%] shrink-0 items-center gap-2 rounded-full border border-[#dbe7ef] bg-white py-1.5 pl-1.5 pr-2.5 text-left hover:border-primary/40">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-white"><MapPin className="size-4" aria-hidden /></span>
          <span className="min-w-0 leading-tight">
            <span className="hidden text-[10.5px] text-muted-foreground min-[400px]:block">আপনার লোকেশন</span>
            <span className="block truncate text-[13.5px] font-bold">{place.id === "gps" ? "বর্তমান অবস্থান" : place.name}</span>
          </span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        </button>
      </div>
      {picking && <LocationPicker place={place} onClose={() => setPicking(false)} onSave={(p) => { savePlace(p); setPlace(p); setPicking(false); }} />}

      {/* Current or next waqt */}
      <div className="px-4 pb-4 pt-4 sm:px-5">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/icons/waqt/${key}.svg`} alt="" width={56} height={56} className="size-14 shrink-0 rounded-2xl ring-1 ring-black/5" />
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-semibold text-primary">{state?.running ? "চলমান ওয়াক্ত" : "পরবর্তী ওয়াক্ত"}</p>
            <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
              <span className="text-2xl font-bold leading-tight text-[#0d3550]">{PRAYER_LABEL[key]}</span>
              <span className="text-[13.5px] tabular-nums text-muted-foreground">{state ? `${hhmm(state.w.start, tz)} – ${hhmm(state.w.end, tz)}` : ""}</span>
            </p>
          </div>
          <Link href={place.id.startsWith("bd/") ? `/prayer-times?district=${place.id.slice(3)}` : "/prayer-times"} className="shrink-0 text-right">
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
              <span className={cn("mt-0.5 block text-[14px] tabular-nums", on ? "font-bold text-[#0d3550]" : "text-foreground/75")}>{w ? hhmm(w.start, tz) : "–"}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
