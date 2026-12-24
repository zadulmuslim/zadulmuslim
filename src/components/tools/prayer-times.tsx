"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, MapPin, Moon, Printer, Share2, Sunrise, Sunset, Check } from "lucide-react";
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
const WAQT_ICON: Partial<Record<PrayerKey, string>> = { fajr: "fajr", dhuhr: "dhuhr", asr: "asr", maghrib: "maghrib", isha: "isha" };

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
    { label: "তাহাজ্জুদ", time: `${fmt(day.lastThird)} থেকে`, hint: "রাতের শেষ তৃতীয়াংশ, সুবহে সাদিকের আগ পর্যন্ত" },
    { label: "ইশরাক", time: `${fmt(addMin(day.sunrise, 15))} থেকে`, hint: "সূর্যোদয়ের প্রায় ১৫ মিনিট পর" },
    { label: "চাশত (দোহা)", time: `${fmt(addMin(day.sunrise, Math.round((day.dhuhr.getTime() - day.sunrise.getTime()) / 240_000)))} – ${fmt(addMin(day.dhuhr, -10), false)}`, hint: "দিনের এক-চতুর্থাংশ পার হলে উত্তম" },
    { label: "আওয়াবীন", time: `${fmt(day.maghrib)} থেকে`, hint: "মাগরিবের ফরয ও সুন্নাতের পর" },
  ] : [];

  return (
    <div className="space-y-5">
      {/* Location and date */}
      <div className="surface flex flex-wrap items-center gap-3 p-3.5 sm:p-4">
        <button type="button" onClick={() => setPicking(true)} aria-haspopup="dialog" className="flex min-w-0 flex-1 items-center gap-3 rounded-xl text-left">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-white"><MapPin className="size-5" aria-hidden /></span>
          <span className="min-w-0">
            <span className="block text-[12px] text-muted-foreground">আপনার লোকেশন</span>
            <span className="flex items-center gap-1 truncate text-[17px] font-bold text-[#0d3550]">{place.id === "gps" ? "বর্তমান অবস্থান" : place.name}{place.country && place.id !== "gps" ? <span className="hidden truncate text-[14px] font-normal text-muted-foreground sm:inline">, {place.country}</span> : null}<ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden /></span>
          </span>
        </button>
        <div className="w-full border-t pt-2.5 text-[13px] leading-snug text-muted-foreground sm:w-auto sm:border-0 sm:pt-0 sm:text-right">
          <p className="font-semibold text-primary">{now ? hijri(now) : "\u00a0"}</p>
          <p>{now ? date(now, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "\u00a0"}</p>
        </div>
      </div>
      {picking && <LocationPicker place={place} onClose={() => setPicking(false)} onSave={choose} />}

      {/* Now */}
      <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        <section aria-label="বর্তমান ওয়াক্ত" className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#0d3550] to-[#0b5f8a] p-5 text-white sm:p-6">
          <span aria-hidden className="pointer-events-none absolute -right-8 -top-10 size-48 rounded-full bg-white/5" />
          {now && state && todayTimes ? (
            <div className="relative flex items-center gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-[14px] text-white/75">{state.current ? "এখন চলছে" : "এখন কোনো ফরয নামাজের ওয়াক্ত নয়"}</p>
                {state.current && <p className="text-[28px] font-bold leading-tight">{PRAYER_LABEL[state.current.key]}<span className="ml-2 text-[15px] font-normal text-white/75">শেষ {fmt(state.current.end, false)}</span></p>}
                {state.current && (
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-[#e6b740]" style={{ width: `${Math.min(100, state.progress * 100)}%` }} /></div>
                )}
                <p className="mt-4 text-[14px] text-white/75">পরবর্তী: <span className="font-semibold text-white">{PRAYER_LABEL[state.upcoming.key]} · {fmt(state.upcoming.start)}</span></p>
                <p className="mt-1 font-mono text-[34px] font-bold tabular-nums leading-none tracking-wide text-[#f3cf8c]" aria-live="off">{clock(state.upcoming.start.getTime() - now.getTime())}</p>
                <p className="mt-1 text-[12.5px] text-white/65">বাকি সময় (ঘণ্টা:মিনিট:সেকেন্ড)</p>
              </div>
              {WAQT_ICON[(state.current ?? state.upcoming).key] && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/icons/waqt/${WAQT_ICON[(state.current ?? state.upcoming).key]}.svg`} alt="" aria-hidden width={88} height={88} className="hidden size-[88px] shrink-0 rounded-3xl min-[380px]:block" />
              )}
            </div>
          ) : <div className="h-44 animate-pulse rounded-xl bg-white/10" />}
        </section>
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "সাহরির শেষ সময়", value: todayTimes?.fajr, icon: Moon },
            { label: "ইফতার", value: todayTimes?.maghrib, icon: Sunset },
            { label: "সূর্যোদয়", value: todayTimes?.sunrise, icon: Sunrise },
            { label: "সূর্যাস্ত", value: todayTimes?.maghrib, icon: Sunset },
          ].map((c) => (
            <div key={c.label} className="surface p-4">
              <c.icon className="size-5 text-[#b07d22]" aria-hidden />
              <p className="mt-2 text-[13px] text-muted-foreground">{c.label}</p>
              <p className="text-[19px] font-bold text-[#0d3550]">{c.value ? fmt(c.value) : "–"}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Day */}
      <section aria-label="দিনের সময়সূচি" className="surface overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b px-3 py-2.5 sm:px-4">
          <button type="button" onClick={() => setOffset((o) => o - 1)} className="grid size-10 place-items-center rounded-full hover:bg-secondary" aria-label="আগের দিন"><ChevronLeft className="size-5" /></button>
          <div className="min-w-0 text-center">
            <h2 className="truncate font-bold text-[#0d3550]">{day ? date(day.date, { weekday: "long", day: "numeric", month: "long" }) : "…"}{offset === 0 && <span className="ml-1.5 rounded-full bg-[#e7f3fa] px-2 py-0.5 text-[12px] text-primary">আজ</span>}</h2>
            <p className="text-[12.5px] text-muted-foreground">{day ? hijri(new Date(day.date.getTime() + 6 * 3_600_000)) : ""}{offset !== 0 && <button type="button" onClick={() => setOffset(0)} className="ml-2 font-semibold text-primary underline">আজকে ফিরুন</button>}</p>
          </div>
          <button type="button" onClick={() => setOffset((o) => o + 1)} className="grid size-10 place-items-center rounded-full hover:bg-secondary" aria-label="পরের দিন"><ChevronRight className="size-5" /></button>
        </div>
        <ul className="grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5">
          {day && waqts(day).map((w) => {
            const active = offset === 0 && state?.current?.key === w.key;
            return (
              <li key={w.key} className={cn("flex items-center gap-3 px-4 py-3.5 sm:border-b lg:flex-col lg:border-b-0 lg:border-r lg:text-center last:lg:border-r-0", active && "bg-[#e7f3fa]")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/icons/waqt/${w.key}.svg`} alt="" aria-hidden width={44} height={44} className="size-11 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-[#0d3550]">{PRAYER_LABEL[w.key]} {active && <span className="ml-1 rounded-full bg-primary px-2 py-0.5 text-[11px] text-white">চলছে</span>}</p>
                  <p className="text-[12.5px] text-muted-foreground">শেষ: {fmt(w.end, false)}{w.key === "asr" && <> · শাফেয়ী: {fmt(day.asrShafi, false)}</>}</p>
                </div>
                <p className="text-[20px] font-bold tabular-nums text-primary">{fmt(w.start, false)}</p>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap gap-2 border-t bg-[#f8fafb] px-4 py-3">
          <button type="button" onClick={shareDay} className="inline-flex h-9 items-center gap-1.5 rounded-full border bg-white px-3.5 text-[13.5px] font-semibold text-[#0d3550] hover:border-primary">{copied ? <Check className="size-4 text-[#2f9e6b]" /> : <Share2 className="size-4" />}{copied ? "কপি হয়েছে" : "শেয়ার করুন"}</button>
          <button type="button" onClick={() => setOffset(0)} className="inline-flex h-9 items-center gap-1.5 rounded-full border bg-white px-3.5 text-[13.5px] font-semibold text-[#0d3550] hover:border-primary"><CalendarDays className="size-4" />আজ</button>
          <span className="ml-auto self-center text-[12.5px] text-muted-foreground">হিসাব: {METHOD_LABEL[place.method]}, আসর হানাফী</span>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section aria-labelledby="nafl" className="surface p-4 sm:p-5">
          <h2 id="nafl" className="mb-3 text-[17px] font-bold text-[#0d3550]">নফল নামাজের সময়</h2>
          <ul className="space-y-2.5">
            {nafl.map((n) => (
              <li key={n.label} className="flex items-start justify-between gap-3">
                <span><span className="block font-semibold">{n.label}</span><span className="block text-[12.5px] text-muted-foreground">{n.hint}</span></span>
                <span className="shrink-0 text-right font-semibold tabular-nums text-primary">{n.time}</span>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="forbidden" className="surface p-4 sm:p-5">
          <h2 id="forbidden" className="mb-3 text-[17px] font-bold text-[#0d3550]">নামাজ নিষিদ্ধ সময়</h2>
          <ul className="space-y-2.5">
            {day && forbiddenTimes(day).map((f) => (
              <li key={f.label} className="flex items-center justify-between gap-3">
                <span className="font-semibold">{f.label}</span>
                <span className="rounded-full bg-[#fdf0ef] px-3 py-1 text-[13.5px] font-semibold tabular-nums text-[#a1352b]">{fmt(f.start, false)} – {fmt(f.end, false)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[12.5px] leading-relaxed text-muted-foreground">এই তিন সময়ে কোনো নামাজ পড়া যায় না (সহীহ মুসলিম ৮৩১)। সময়গুলো আনুমানিক।</p>
        </section>
      </div>

      {/* Month */}
      <section ref={monthRef} aria-label="মাসিক সময়সূচি" className="surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2.5 sm:px-4">
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => setMonthShift((m) => m - 1)} className="grid size-9 place-items-center rounded-full hover:bg-secondary print:hidden" aria-label="আগের মাস"><ChevronLeft className="size-5" /></button>
            <h2 className="px-1 font-bold text-[#0d3550]">{monthYm ? date(new Date(Date.UTC(monthYm[0], monthYm[1] - 1, 15)), { month: "long", year: "numeric" }) : "মাসিক সময়সূচি"} – {place.name}</h2>
            <button type="button" onClick={() => setMonthShift((m) => m + 1)} className="grid size-9 place-items-center rounded-full hover:bg-secondary print:hidden" aria-label="পরের মাস"><ChevronRight className="size-5" /></button>
          </div>
          <div className="flex gap-2 print:hidden">
            {monthShift !== 0 && <button type="button" onClick={() => setMonthShift(0)} className="rounded-full border px-3 py-1.5 text-[13px] font-semibold hover:border-primary">এই মাস</button>}
            <button type="button" onClick={() => printSection(monthRef.current, `নামাজের সময়সূচি – ${place.name}`)} className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-semibold hover:border-primary"><Printer className="size-3.5" /> প্রিন্ট / PDF</button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-[14px]">
            <thead className="bg-[#f4f8fa] text-[12.5px] text-muted-foreground">
              <tr>{["তারিখ", "সাহরি শেষ", "ফজর", "সূর্যোদয়", "যোহর", "আসর", "মাগরিব/ইফতার", "ইশা"].map((h) => <th key={h} scope="col" className="px-3 py-2 text-left font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y">
              {month.map((d) => {
                const isToday = today && ymdIn(new Date(d.date.getTime()), "UTC").join() === today.join();
                return (
                  <tr key={d.date.toISOString()} className={cn("tabular-nums", isToday && "bg-[#e7f3fa] font-semibold")}>
                    <td className="whitespace-nowrap px-3 py-2">{date(new Date(d.date.getTime()), { day: "numeric", weekday: "short", timeZone: "UTC" })}</td>
                    {[addMin(d.fajr, -1), d.fajr, d.sunrise, d.dhuhr, d.asr, d.maghrib, d.isha].map((t, i) => <td key={i} className="px-3 py-2">{fmt(t, false)}</td>)}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <p className="rounded-xl border border-dashed bg-card px-4 py-3 text-[12.5px] leading-relaxed text-muted-foreground">
        লোকেশনের অক্ষাংশ-দ্রাঘিমাংশ ধরে হিসাব করা; স্থানীয় মসজিদের সময়সূচির সাথে {toBnDigits(1)}–{toBnDigits(3)} মিনিট পার্থক্য হতে পারে। সতর্কতার জন্য সাহরি শেষ সময়ের কয়েক মিনিট আগে খাওয়া শেষ করুন এবং ওয়াক্ত শুরুর কয়েক মিনিট পরে নামাজ আদায় করুন।
      </p>
    </div>
  );
}
