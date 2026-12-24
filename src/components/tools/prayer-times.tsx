"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Ban, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, MapPin, Moon, MoonStar, Printer, Share2, Sun, Sunrise, Sunset } from "lucide-react";
import { LocationPicker } from "@/components/home/location-picker";
import { DEFAULT_PLACE, loadPlace, METHOD_LABEL, placeOf, savePlace, COUNTRIES, type Place } from "@/data/locations";
import { hijriBn } from "@/lib/hijri";
import { printSection } from "@/lib/print-section";
import { computeDay, forbiddenTimes, formatTime, PRAYER_LABEL, waqts, ymdIn, type DayTimes, type PrayerKey } from "@/lib/prayer";
import { cn, toBnDigits } from "@/lib/utils";

const ymdAdd = ([y, m, d]: [number, number, number], days: number): [number, number, number] => {
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()];
};
const addMin = (d: Date, min: number) => new Date(d.getTime() + min * 60_000);
const two = (n: number) => toBnDigits(String(n).padStart(2, "0"));
function clock(ms: number) {
  const t = Math.max(0, Math.floor(ms / 1000));
  return `${two(Math.floor(t / 3600))}:${two(Math.floor((t % 3600) / 60))}:${two(t % 60)}`;
}

/** Prayer times for any city: now and next with a live countdown, today's waqts, nafl times, forbidden times and the month. */
export function PrayerTimesTool({ initialSlug }: { initialSlug?: string }) {
  const monthRef = useRef<HTMLElement>(null);
  const [place, setPlace] = useState<Place>(DEFAULT_PLACE);
  const [now, setNow] = useState<Date | null>(null);
  const [offset, setOffset] = useState(0);
  const [monthShift, setMonthShift] = useState(0);
  const [picking, setPicking] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const bd = COUNTRIES.find((c) => c.code === "bd")!;
    const fromUrl = initialSlug ? placeOf(bd, initialSlug) : null;
    setPlace(fromUrl ?? loadPlace());
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    const onPlace = (e: Event) => setPlace((e as CustomEvent<Place>).detail);
    window.addEventListener("zm:place", onPlace);
    return () => { clearInterval(t); window.removeEventListener("zm:place", onPlace); };
  }, [initialSlug]);

  function choose(p: Place) {
    savePlace(p);
    setPlace(p);
    setPicking(false);
    const url = new URL(window.location.href);
    if (p.id.startsWith("bd/")) url.searchParams.set("district", p.id.slice(3)); else url.searchParams.delete("district");
    window.history.replaceState(null, "", url);
  }

  const tz = place.tz;
  const fmt = (d: Date, part = true) => formatTime(d, part, tz);
  const date = (d: Date, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("bn-BD", { timeZone: tz, ...opts }).format(d);
  const hijri = (d: Date) => hijriBn(d, tz, place.id.startsWith("bd/") || (place.id === "gps" && tz === "Asia/Dhaka") ? undefined : 0);

  const today = now ? ymdIn(now, tz) : null;
  const shown = today ? ymdAdd(today, offset) : null;
  const calc = (ymd: [number, number, number]) => computeDay(place.lat, place.lng, ...ymd, place.method);
  const day: DayTimes | null = useMemo(() => (shown ? calc(shown) : null), [place, shown?.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const todayTimes = useMemo(() => (today ? calc(today) : null), [place, today?.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  const state = useMemo(() => {
    if (!now || !todayTimes || !today) return null;
    const list = waqts(todayTimes);
    let current = list.find((w) => now >= w.start && now <= w.end) ?? null;
    if (!current && now < todayTimes.fajr) {
      const y = calc(ymdAdd(today, -1));
      if (now >= y.isha) current = { key: "isha" as const, start: y.isha, end: todayTimes.fajr };
    }
    const upcoming = list.find((w) => w.start > now) ?? { key: "fajr" as const, start: todayTimes.nextFajr, end: todayTimes.nextFajr };
    const progress = current ? (now.getTime() - current.start.getTime()) / (current.end.getTime() - current.start.getTime()) : 0;
    return { current, upcoming, progress };
  }, [now, todayTimes]); // eslint-disable-line react-hooks/exhaustive-deps

  const monthYm = useMemo(() => {
    if (!today) return null;
    const t = new Date(Date.UTC(today[0], today[1] - 1 + monthShift, 1));
    return [t.getUTCFullYear(), t.getUTCMonth() + 1] as const;
  }, [today?.join(), monthShift]); // eslint-disable-line react-hooks/exhaustive-deps
  const month = useMemo(() => {
    if (!monthYm) return [];
    const [y, m] = monthYm;
    const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return Array.from({ length: days }, (_, i) => calc([y, m, i + 1]));
  }, [place, monthYm?.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  async function shareDay() {
    if (!day) return;
    const lines = [`নামাজের সময় – ${place.name}`, date(day.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" }), ...waqts(day).map((w) => `${PRAYER_LABEL[w.key]}: ${fmt(w.start, false)}`), `সূর্যোদয়: ${fmt(day.sunrise, false)}`, `ইফতার: ${fmt(day.maghrib, false)}`, location.href];
    const text = lines.join("\n");
    if (navigator.share) { try { await navigator.share({ title: `নামাজের সময় – ${place.name}`, text }); return; } catch { return; } }
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {}
  }

  const nafl = day ? [
    { label: "তাহাজ্জুদ", time: fmt(day.lastThird), note: "রাতের শেষ তৃতীয়াংশ থেকে সুবহে সাদিক পর্যন্ত", icon: Moon, tone: "bg-[#eae8f8] text-[#4b3fa6]" },
    { label: "ইশরাক", time: fmt(addMin(day.sunrise, 15)), note: "সূর্যোদয়ের প্রায় ১৫ মিনিট পর", icon: Sunrise, tone: "bg-[#fdf1e1] text-[#b0661c]" },
    { label: "চাশত (দোহা)", time: fmt(addMin(day.sunrise, Math.round((day.dhuhr.getTime() - day.sunrise.getTime()) / 240_000))), note: `দিনের এক-চতুর্থাংশ পার হলে, ${fmt(addMin(day.dhuhr, -10), false)} পর্যন্ত`, icon: Sun, tone: "bg-[#fff6d6] text-[#a07a00]" },
    { label: "আওয়াবীন", time: fmt(day.maghrib), note: "মাগরিবের ফরয ও সুন্নাতের পর", icon: Sunset, tone: "bg-[#fdeaea] text-[#b0413e]" },
  ] : [];

  // The waqt to show in the hero: the running one, or the next one with progress since the last ended.
  const hero = useMemo(() => {
    if (!now || !todayTimes || !state) return null;
    if (state.current) {
      return { key: state.current.key, running: true, start: state.current.start, end: state.current.end, left: state.current.end.getTime() - now.getTime(), progress: state.progress };
    }
    const list = waqts(todayTimes);
    const idx = list.findIndex((w) => w.start > now);
    const from = idx > 0 ? list[idx - 1]!.end : todayTimes.sunrise;
    const w = state.upcoming;
    const span = Math.max(1, w.start.getTime() - from.getTime());
    return { key: w.key, running: false, start: w.start, end: w.end, left: w.start.getTime() - now.getTime(), progress: Math.min(1, Math.max(0, (now.getTime() - from.getTime()) / span)) };
  }, [now, todayTimes, state]);

  const KEYS: PrayerKey[] = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
  const todayList = todayTimes ? waqts(todayTimes) : [];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Hero: location, dates, now/next, five times – one card */}
      <section aria-label="আজকের নামাজের সময়" className="overflow-hidden rounded-[24px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.1)] ring-1 ring-[#dbe7ef]">
        <div className="relative overflow-hidden bg-gradient-to-br from-[#0d3550] via-[#0b4f74] to-[#0b5f8a] px-4 pb-5 pt-4 text-white sm:px-6 sm:pb-6 sm:pt-5">
          <svg aria-hidden className="pointer-events-none absolute -right-10 -top-12 h-56 w-56 text-white/[0.06]" viewBox="0 0 100 100"><path fill="currentColor" d="M50 0l11 27 29-2-22 19 9 28-27-15-27 15 9-28L10 25l29 2z" /></svg>
          <div className="relative flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => setPicking(true)} aria-haspopup="dialog" className="flex min-w-0 max-w-full items-center gap-2 rounded-full bg-white/10 py-1.5 pl-1.5 pr-3 text-left ring-1 ring-white/15 backdrop-blur hover:bg-white/15">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#e6b740] text-[#0d3550]"><MapPin className="size-4" aria-hidden /></span>
              <span className="min-w-0 leading-tight">
                <span className="block text-[10.5px] text-white/70">আপনার লোকেশন</span>
                <span className="block truncate text-[15px] font-bold">{place.id === "gps" ? "বর্তমান অবস্থান" : place.name}{place.country && place.id !== "gps" && !place.id.startsWith("bd/") ? `, ${place.country}` : ""}</span>
              </span>
              <ChevronDown className="size-4 shrink-0 text-white/70" aria-hidden />
            </button>
            <div className="ml-auto text-right leading-tight">
              <p className="text-[15px] font-bold text-[#f3cf8c]">{now ? hijri(now) : "\u00a0"}</p>
              <p className="mt-0.5 text-[12.5px] text-white/75">{now ? date(now, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "\u00a0"}</p>
            </div>
          </div>

          {hero && now ? (
            <div className="relative mt-5 flex items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/icons/waqt/${hero.key}.svg`} alt="" aria-hidden width={72} height={72} className="size-16 shrink-0 rounded-2xl ring-2 ring-white/20 sm:size-[72px]" />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-[#9fd3f0]">{hero.running ? "চলমান ওয়াক্ত" : "পরবর্তী ওয়াক্ত"}</p>
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-[28px] font-bold leading-tight sm:text-[32px]">{PRAYER_LABEL[hero.key]}</span>
                  <span className="text-[13.5px] tabular-nums text-white/75">{fmt(hero.start, false)} – {fmt(hero.end, false)}</span>
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-mono text-[26px] font-bold tabular-nums leading-none text-[#f3cf8c] sm:text-[34px]">{clock(hero.left)}</p>
                <p className="mt-1.5 text-[12px] text-white/70">{hero.running ? "শেষ হতে বাকি" : "শুরু হতে বাকি"}</p>
              </div>
            </div>
          ) : <div className="mt-5 h-[72px] animate-pulse rounded-2xl bg-white/10" />}
          <div className="relative mt-4 h-2 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-label="ওয়াক্তের অগ্রগতি" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((hero?.progress ?? 0) * 100)}>
            <div className="h-full rounded-full bg-gradient-to-r from-[#7cc4ea] to-[#e6b740] transition-[width] duration-1000" style={{ width: `${(hero?.progress ?? 0) * 100}%` }} />
          </div>
        </div>
        <ol className="grid grid-cols-5">
          {KEYS.map((k) => {
            const w = todayList.find((x) => x.key === k);
            const on = hero?.key === k;
            return (
              <li key={k} className={cn("relative py-3 text-center", on && "bg-[#eef6fb]")}>
                {on && <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-t-full bg-[#e6b740]" aria-hidden />}
                <span className={cn("block text-[13px]", on ? "font-bold text-primary" : "text-muted-foreground")}>{PRAYER_LABEL[k]}</span>
                <span className={cn("mt-0.5 block text-[15px] tabular-nums", on ? "font-bold text-[#0d3550]" : "font-semibold text-foreground/80")}>{w ? fmt(w.start, false) : "–"}</span>
              </li>
            );
          })}
        </ol>
      </section>
      {picking && <LocationPicker place={place} onClose={() => setPicking(false)} onSave={choose} />}

      {/* Sehri, iftar, sunrise, sunset */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "সাহরির শেষ", value: todayTimes?.fajr, icon: Moon, tone: "from-[#eae8f8] text-[#4b3fa6]" },
          { label: "ইফতার", value: todayTimes?.maghrib, icon: Sunset, tone: "from-[#fdeaea] text-[#b0413e]" },
          { label: "সূর্যোদয়", value: todayTimes?.sunrise, icon: Sunrise, tone: "from-[#fdf1e1] text-[#b0661c]" },
          { label: "মধ্যরাত", value: todayTimes?.midnight, icon: MoonStar, tone: "from-[#e4f0f7] text-[#0b5f8a]" },
        ].map((c) => (
          <div key={c.label} className="surface flex items-center gap-3 p-3.5 sm:p-4">
            <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br to-white", c.tone)}><c.icon className="size-5" aria-hidden /></span>
            <span className="min-w-0">
              <span className="block text-[12.5px] text-muted-foreground">{c.label}</span>
              <span className="block text-[17px] font-bold tabular-nums text-[#0d3550]">{c.value ? fmt(c.value) : "–"}</span>
            </span>
          </div>
        ))}
      </div>

      {/* Any day */}
      <section aria-labelledby="day-h" className="surface overflow-hidden">
        <div className="flex items-center gap-2 border-b bg-[#f8fbfd] px-2 py-2 sm:px-3">
          <button type="button" onClick={() => setOffset((o) => o - 1)} className="grid size-10 place-items-center rounded-full hover:bg-white" aria-label="আগের দিন"><ChevronLeft className="size-5" /></button>
          <div className="min-w-0 flex-1 text-center">
            <h2 id="day-h" className="truncate text-[16px] font-bold text-[#0d3550]">
              {day ? date(day.date, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }) : "…"}
              {offset === 0 && <span className="ml-1.5 rounded-full bg-primary px-2 py-0.5 align-middle text-[11px] text-white">আজ</span>}
            </h2>
            <p className="text-[12.5px] text-muted-foreground">{day ? hijri(new Date(day.date.getTime() + 6 * 3_600_000)) : ""}</p>
          </div>
          <button type="button" onClick={() => setOffset((o) => o + 1)} className="grid size-10 place-items-center rounded-full hover:bg-white" aria-label="পরের দিন"><ChevronRight className="size-5" /></button>
        </div>
        <ol className="divide-y">
          {day && waqts(day).map((w) => {
            const active = offset === 0 && state?.current?.key === w.key;
            return (
              <li key={w.key} className={cn("flex items-center gap-3 px-4 py-3", active && "bg-[#eef6fb]")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/icons/waqt/${w.key}.svg`} alt="" aria-hidden width={44} height={44} className="size-11 shrink-0 rounded-xl ring-1 ring-black/5" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 font-bold text-[#0d3550]">{PRAYER_LABEL[w.key]}{active && <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] text-white">চলছে</span>}</p>
                  <p className="text-[12.5px] text-muted-foreground">
                    শেষ {fmt(w.end, false)}{w.key === "asr" && <> · শাফেয়ী মতে শুরু {fmt(day.asrShafi, false)}</>}{w.key === "fajr" && <> · সূর্যোদয় {fmt(day.sunrise, false)}</>}
                  </p>
                </div>
                <p className="text-right"><span className="block text-[20px] font-bold tabular-nums text-primary">{fmt(w.start, false)}</span><span className="block text-[11.5px] text-muted-foreground">{fmt(w.start).split(" ")[0]}</span></p>
              </li>
            );
          })}
        </ol>
        <div className="flex flex-wrap items-center gap-2 border-t bg-[#f8fbfd] px-4 py-3">
          <button type="button" onClick={shareDay} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13.5px] font-semibold text-white hover:bg-primary/90">{copied ? <Check className="size-4" /> : <Share2 className="size-4" />}{copied ? "কপি হয়েছে" : "শেয়ার করুন"}</button>
          {offset !== 0 && <button type="button" onClick={() => setOffset(0)} className="inline-flex h-9 items-center gap-1.5 rounded-full border bg-white px-3.5 text-[13.5px] font-semibold text-[#0d3550] hover:border-primary"><CalendarDays className="size-4" />আজকে ফিরুন</button>}
          <span className="ml-auto text-[12px] text-muted-foreground">{METHOD_LABEL[place.method]} · আসর হানাফী</span>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section aria-labelledby="nafl" className="surface p-4 sm:p-5">
          <h2 id="nafl" className="mb-3 text-[17px] font-bold text-[#0d3550]">নফল নামাজের সময়</h2>
          <ul className="space-y-2">
            {nafl.map((n) => (
              <li key={n.label} className="flex items-center gap-3 rounded-2xl border border-[#edf2f6] p-3">
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", n.tone)}><n.icon className="size-5" aria-hidden /></span>
                <span className="min-w-0 flex-1"><span className="block font-semibold text-[#0d3550]">{n.label}</span><span className="block text-[12.5px] leading-snug text-muted-foreground">{n.note}</span></span>
                <span className="shrink-0 text-[15px] font-bold tabular-nums text-primary">{n.time}</span>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="forbidden" className="surface p-4 sm:p-5">
          <h2 id="forbidden" className="mb-3 text-[17px] font-bold text-[#0d3550]">নামাজ নিষিদ্ধ সময়</h2>
          <ul className="space-y-2">
            {day && forbiddenTimes(day).map((f) => (
              <li key={f.label} className="flex items-center gap-3 rounded-2xl border border-[#f6e3e2] bg-[#fffafa] p-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#fdeaea] text-[#b0413e]"><Ban className="size-5" aria-hidden /></span>
                <span className="min-w-0 flex-1 font-semibold text-[#0d3550]">{f.label}</span>
                <span className="shrink-0 text-[14px] font-bold tabular-nums text-[#a1352b]">{fmt(f.start, false)} – {fmt(f.end, false)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[12.5px] leading-relaxed text-muted-foreground">এই তিন সময়ে কোনো নামাজ পড়া যায় না (সহীহ মুসলিম ৮৩১)। সময়গুলো আনুমানিক।</p>
        </section>
      </div>

      {/* Month */}
      <section ref={monthRef} aria-label="মাসিক সময়সূচি" className="surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-[#f8fbfd] px-2 py-2 sm:px-3">
          <div className="flex min-w-0 items-center gap-1">
            <button type="button" onClick={() => setMonthShift((m) => m - 1)} className="grid size-9 place-items-center rounded-full hover:bg-white print:hidden" aria-label="আগের মাস"><ChevronLeft className="size-5" /></button>
            <h2 className="truncate px-1 text-[16px] font-bold text-[#0d3550]">{monthYm ? date(new Date(Date.UTC(monthYm[0], monthYm[1] - 1, 15)), { month: "long", year: "numeric", timeZone: "UTC" }) : "মাসিক সময়সূচি"}<span className="font-normal text-muted-foreground"> · {place.name}</span></h2>
            <button type="button" onClick={() => setMonthShift((m) => m + 1)} className="grid size-9 place-items-center rounded-full hover:bg-white print:hidden" aria-label="পরের মাস"><ChevronRight className="size-5" /></button>
          </div>
          <div className="flex gap-2 print:hidden">
            {monthShift !== 0 && <button type="button" onClick={() => setMonthShift(0)} className="rounded-full border bg-white px-3 py-1.5 text-[13px] font-semibold hover:border-primary">এই মাস</button>}
            <button type="button" onClick={() => printSection(monthRef.current, `নামাজের সময়সূচি – ${place.name}`)} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-[13px] font-semibold text-white"><Printer className="size-3.5" /> প্রিন্ট / PDF</button>
          </div>
        </div>
        <div className="max-h-[560px] overflow-auto">
          <table className="w-full min-w-[620px] text-[14px]">
            <thead className="sticky top-0 z-10 bg-[#0d3550] text-[12.5px] text-white">
              <tr>{["তারিখ", "সাহরি শেষ", "ফজর", "সূর্যোদয়", "যোহর", "আসর", "মাগরিব/ইফতার", "ইশা"].map((h) => <th key={h} scope="col" className="px-3 py-2.5 text-left font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody>
              {month.map((d, i) => {
                const isToday = today && ymdIn(new Date(d.date.getTime()), "UTC").join() === today.join();
                const friday = new Date(d.date.getTime()).getUTCDay() === 5;
                return (
                  <tr key={d.date.toISOString()} className={cn("tabular-nums", i % 2 ? "bg-[#f8fbfd]" : "bg-white", friday && "bg-[#fdf8ec]", isToday && "bg-[#e7f3fa] font-bold text-[#0d3550]")}>
                    <td className="whitespace-nowrap px-3 py-2">{date(new Date(d.date.getTime()), { day: "numeric", weekday: "short", timeZone: "UTC" })}{isToday && <span className="ml-1.5 rounded-full bg-primary px-1.5 text-[10.5px] text-white">আজ</span>}</td>
                    {[addMin(d.fajr, -1), d.fajr, d.sunrise, d.dhuhr, d.asr, d.maghrib, d.isha].map((t, k) => <td key={k} className="px-3 py-2">{fmt(t, false)}</td>)}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="border-t px-4 py-2 text-[12px] text-muted-foreground"><span className="mr-1 inline-block size-2.5 rounded-sm bg-[#fdf8ec] ring-1 ring-[#f0dcae]" />জুমাবার</p>
      </section>

      <p className="rounded-2xl border border-dashed border-[#cfdde7] bg-white/60 px-4 py-3 text-[12.5px] leading-relaxed text-muted-foreground">
        লোকেশনের অক্ষাংশ-দ্রাঘিমাংশ ধরে হিসাব করা; স্থানীয় মসজিদের সময়সূচির সাথে {toBnDigits(1)}–{toBnDigits(3)} মিনিট পার্থক্য হতে পারে। সতর্কতার জন্য সাহরির শেষ সময়ের কয়েক মিনিট আগে খাওয়া শেষ করুন এবং ওয়াক্ত শুরুর কয়েক মিনিট পরে নামাজ আদায় করুন।
      </p>
    </div>
  );
}
