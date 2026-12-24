"use client";
import { MicButton } from "@/components/search/mic-button";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Building2, Calculator, Check, ChevronRight, ChevronsUpDown, Globe2, Loader2, LocateFixed, MapPin, Search, ShieldCheck, X } from "lucide-react";
import { COUNTRIES, METHOD_LABEL, nearestPlace, placeOf, type Place } from "@/data/locations";
import type { MethodKey } from "@/lib/prayer";
import { cn, toBnDigits } from "@/lib/utils";

type Option = { value: string; label: string; hint?: string };

/** A select that opens a searchable list inside the dialog. */
function SearchSelect({ id, value, options, placeholder, onChange, searchLabel }: { id: string; value: string; options: Option[]; placeholder: string; onChange: (v: string) => void; searchLabel: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const current = options.find((o) => o.value === value);
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? options.filter((o) => o.label.toLowerCase().includes(t) || o.value.includes(t)) : options;
  }, [q, options]);
  useEffect(() => { if (open) { setQ(""); setTimeout(() => input.current?.focus(), 0); } }, [open]);
  return (
    <div className="relative">
      <button id={id} type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className={cn("flex h-12 w-full items-center justify-between rounded-xl border bg-white px-4 text-left text-[15px] transition-colors", open ? "border-primary ring-4 ring-primary/10" : "border-[#dbe5ec] hover:border-primary/40")}>
        <span className={cn("truncate", !current && "text-muted-foreground")}>{current?.label ?? placeholder}</span>
        <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </button>
      {open && (
        <div className="absolute inset-x-0 top-[calc(100%+6px)] z-10 overflow-hidden rounded-xl border bg-white shadow-[0_2px_12px_rgba(0,0,0,0.12)]">
          <label className="flex items-center gap-2 border-b px-3">
            <Search className="size-4 text-muted-foreground" aria-hidden />
            <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} aria-label={searchLabel} placeholder={searchLabel}
              onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); } if (e.key === "Enter" && shown[0]) { onChange(shown[0].value); setOpen(false); } }}
              className="h-11 w-full bg-transparent text-[15px] outline-none" />
            <MicButton onText={setQ} className="size-8 shrink-0" />
          </label>
          <ul className="max-h-56 overflow-y-auto py-1" role="listbox">
            {shown.length === 0 && <li className="px-4 py-3 text-sm text-muted-foreground">কিছু পাওয়া যায়নি</li>}
            {shown.map((o) => (
              <li key={o.value}>
                <button type="button" role="option" aria-selected={o.value === value} onClick={() => { onChange(o.value); setOpen(false); }}
                  className={cn("flex w-full items-center gap-2 px-4 py-2.5 text-left text-[15px] hover:bg-secondary", o.value === value && "font-semibold text-primary")}>
                  <span className="flex-1 truncate">{o.label}</span>
                  {o.hint && <span className="text-xs text-muted-foreground">{o.hint}</span>}
                  {o.value === value && <Check className="size-4" aria-hidden />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Location dialog: detect the device location, or pick a country and city; optional calculation method. */
export function LocationPicker({ place, onClose, onSave }: { place: Place; onClose: () => void; onSave: (p: Place) => void }) {
  const initialCountry = place.id === "gps" ? "" : place.id.split("/")[0]!;
  const [country, setCountry] = useState(initialCountry || "bd");
  const [city, setCity] = useState(place.id === "gps" ? "" : place.id.split("/")[1] ?? "");
  const [method, setMethod] = useState<MethodKey>(place.method);
  const [gps, setGps] = useState<Place | null>(place.id === "gps" ? place : null);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; document.removeEventListener("keydown", onKey); };
  }, [onClose]);

  const c = COUNTRIES.find((x) => x.code === country)!;
  const countryOptions = COUNTRIES.map((x) => ({ value: x.code, label: x.name }));
  const cityOptions = c.cities.map((x) => ({ value: x.slug, label: x.name }));
  const methodOptions = (Object.keys(METHOD_LABEL) as MethodKey[]).map((k) => ({ value: k, label: METHOD_LABEL[k] }));

  function chooseCountry(code: string) {
    setCountry(code); setCity(""); setGps(null);
    setMethod(COUNTRIES.find((x) => x.code === code)!.method);
  }

  function detect() {
    if (!navigator.geolocation) return setError("এই ব্রাউজারে লোকেশন জানা সম্ভব নয়। নিচ থেকে নিজে বেছে নিন।");
    setLocating(true); setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        const { place: near, km } = nearestPlace(lat, lng);
        const [cc, slug] = near.id.split("/") as [string, string];
        setCountry(cc);
        if (km <= 40) {
          setCity(slug); setGps(null);
        } else {
          setCity("");
          setGps({ id: "gps", name: `আমার বর্তমান অবস্থান (${near.name}-এর কাছে)`, country: near.country, lat, lng, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || near.tz, method: near.method });
        }
        setMethod(near.method);
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        setError(err.code === err.PERMISSION_DENIED ? "লোকেশনের অনুমতি দেওয়া হয়নি। ব্রাউজারের সেটিংস থেকে অনুমতি দিন, অথবা নিচ থেকে নিজে বেছে নিন।" : "লোকেশন পাওয়া যায়নি। আবার চেষ্টা করুন, অথবা নিচ থেকে নিজে বেছে নিন।");
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 600000 },
    );
  }

  const chosen: Place | null = gps ?? (city ? placeOf(c, city) : null);
  function save() {
    if (!chosen) return;
    onSave({ ...chosen, method });
  }

  if (!mounted) return null;
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[#0b2233]/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="loc-title" className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[26px] bg-white shadow-[0_2px_12px_rgba(0,0,0,0.12)] sm:rounded-[26px]">
        {/* Head */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#0f6c9c] to-[#0d3550] px-5 pb-5 pt-5 text-white sm:px-6">
          <span aria-hidden className="absolute -right-10 -top-16 size-44 rounded-full bg-white/[.07]" />
          <span aria-hidden className="absolute -bottom-20 right-16 size-40 rounded-full bg-white/[.05]" />
          <div className="relative flex items-start gap-3.5">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/20"><MapPin className="size-6" aria-hidden /></span>
            <div className="min-w-0 flex-1">
              <h2 id="loc-title" className="text-xl font-bold leading-snug">আপনার লোকেশন নির্বাচন করুন</h2>
              <p className="mt-0.5 text-[13.5px] text-white/80">নামাজের সময় ও হিজরি তারিখ সঠিকভাবে দেখাতে</p>
            </div>
            <button type="button" onClick={onClose} aria-label="বন্ধ করুন" className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-white/15"><X className="size-5" /></button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          <button type="button" onClick={detect} disabled={locating}
            className="flex w-full items-center gap-3.5 rounded-2xl border border-[#cfe3ef] bg-[#f1f8fc] p-3.5 text-left transition-colors hover:border-primary/40 hover:bg-[#e9f4fa] disabled:opacity-70">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary text-white">
              {locating ? <Loader2 className="size-6 animate-spin" aria-hidden /> : <LocateFixed className="size-6" aria-hidden />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] font-bold text-[#0d3550]">{locating ? "লোকেশন খোঁজা হচ্ছে…" : "অটোমেটিক স্থান শনাক্ত করুন"}</span>
              <span className="block text-[13px] text-muted-foreground">আপনার ডিভাইসের লোকেশন ব্যবহার করে</span>
            </span>
            <ChevronRight className="size-5 text-primary" aria-hidden />
          </button>
          {error && <p role="alert" className="rounded-xl bg-[#fdf0ef] px-3.5 py-2.5 text-[13.5px] text-[#a1352b]">{error}</p>}
          {gps && (
            <p className="flex items-start gap-2 rounded-xl bg-[#eef8f2] px-3.5 py-2.5 text-[13.5px] text-[#1f6b45]">
              <Check className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>{gps.name} শনাক্ত হয়েছে ({toBnDigits(gps.lat.toFixed(3))}, {toBnDigits(gps.lng.toFixed(3))})। সংরক্ষণ করুন চাপুন।</span>
            </p>
          )}

          <div className="flex items-center gap-3 text-[13px] text-muted-foreground"><span className="h-px flex-1 bg-border" />অথবা নিজে নির্বাচন করুন<span className="h-px flex-1 bg-border" /></div>

          <div>
            <label htmlFor="loc-country" className="mb-2 flex items-center gap-2 text-[15px] font-bold text-[#0d3550]"><Globe2 className="size-[18px] text-primary" aria-hidden />দেশ</label>
            <SearchSelect id="loc-country" value={country} options={countryOptions} placeholder="দেশ নির্বাচন করুন" onChange={chooseCountry} searchLabel="দেশ খুঁজুন" />
          </div>
          <div>
            <label htmlFor="loc-city" className="mb-2 flex items-center gap-2 text-[15px] font-bold text-[#0d3550]"><Building2 className="size-[18px] text-primary" aria-hidden />{country === "bd" ? "জেলা / শহর" : "শহর"}</label>
            <SearchSelect id="loc-city" value={city} options={cityOptions} placeholder={gps ? "বর্তমান অবস্থান ব্যবহার হচ্ছে" : "শহর নির্বাচন করুন"} onChange={(v) => { setCity(v); setGps(null); }} searchLabel="শহর খুঁজুন" />
          </div>
          <details className="group rounded-xl border border-[#e3ebf1] px-4 py-3">
            <summary className="flex cursor-pointer list-none items-center gap-2 text-[14px] font-semibold text-[#0d3550]">
              <Calculator className="size-[18px] shrink-0 text-primary" aria-hidden /><span className="whitespace-nowrap">হিসাব পদ্ধতি</span>
              <span className="ml-auto min-w-0 truncate text-xs font-normal text-muted-foreground">{METHOD_LABEL[method]}</span>
            </summary>
            <div className="mt-3">
              <SearchSelect id="loc-method" value={method} options={methodOptions} placeholder="পদ্ধতি" onChange={(v) => setMethod(v as MethodKey)} searchLabel="পদ্ধতি খুঁজুন" />
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">দেশ বেছে নিলে সেখানে প্রচলিত পদ্ধতি নিজে থেকে বসে যায়। আসরের সময় হানাফি মাযহাব অনুযায়ী।</p>
            </div>
          </details>
        </div>

        {/* Foot */}
        <div className="border-t bg-[#f7f9fb] px-5 pb-4 pt-4 sm:px-6">
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={onClose} className="h-12 rounded-xl border bg-white text-[15px] font-semibold hover:bg-muted">বাতিল</button>
            <button type="button" onClick={save} disabled={!chosen} className="h-12 rounded-xl bg-primary text-[15px] font-semibold text-white hover:bg-primary/90 disabled:opacity-50">সংরক্ষণ করুন</button>
          </div>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground"><ShieldCheck className="size-4 text-[#2f9e6b]" aria-hidden />আপনার লোকেশন শুধু এই ডিভাইসেই থাকে, কোথাও পাঠানো হয় না</p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
