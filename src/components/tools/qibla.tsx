"use client";
import { useEffect, useRef, useState } from "react";
import { Compass, LocateFixed } from "lucide-react";
import { loadPlace, type Place } from "@/data/locations";
import { toBnDigits } from "@/lib/utils";

const KAABA = { lat: 21.4225, lng: 39.8262 };
const rad = (d: number) => (d * Math.PI) / 180, deg = (r: number) => (r * 180) / Math.PI;

/** Great-circle bearing from a point to the Kaaba, in degrees from true north. */
function qiblaBearing(lat: number, lng: number) {
  const φ = rad(lat), λ = rad(lng), φk = rad(KAABA.lat), λk = rad(KAABA.lng);
  const y = Math.sin(λk - λ), x = Math.cos(φ) * Math.tan(φk) - Math.sin(φ) * Math.cos(λk - λ);
  return (deg(Math.atan2(y, x)) + 360) % 360;
}
function distanceKm(lat: number, lng: number) {
  const dφ = rad(KAABA.lat - lat), dλ = rad(KAABA.lng - lng);
  const h = Math.sin(dφ / 2) ** 2 + Math.cos(rad(lat)) * Math.cos(rad(KAABA.lat)) * Math.sin(dλ / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** Qibla direction from the saved location (or the device), with a live compass on phones. */
export function Qibla() {
  const [pos, setPos] = useState<{ lat: number; lng: number; name: string } | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const listening = useRef(false);

  useEffect(() => { const p: Place = loadPlace(); setPos({ lat: p.lat, lng: p.lng, name: p.id === "gps" ? "আপনার অবস্থান" : p.name }); }, []);

  function locate() {
    if (!navigator.geolocation) return setMsg("এই ব্রাউজারে লোকেশন জানা যায় না।");
    navigator.geolocation.getCurrentPosition((p) => setPos({ lat: p.coords.latitude, lng: p.coords.longitude, name: "আপনার বর্তমান অবস্থান" }), () => setMsg("লোকেশনের অনুমতি পাওয়া যায়নি।"), { timeout: 12000 });
  }
  async function startCompass() {
    const D = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    try { if (D.requestPermission && (await D.requestPermission()) !== "granted") return setMsg("কম্পাসের অনুমতি দেওয়া হয়নি।"); } catch {}
    if (listening.current) return;
    listening.current = true;
    const onAbs = (e: DeviceOrientationEvent & { webkitCompassHeading?: number }) => {
      const h = e.webkitCompassHeading ?? (e.alpha != null ? 360 - e.alpha : null);
      if (h != null) setHeading(h);
    };
    window.addEventListener("deviceorientationabsolute", onAbs as EventListener);
    window.addEventListener("deviceorientation", onAbs as EventListener);
    setTimeout(() => setMsg((m) => m ?? (heading == null ? "এই ডিভাইসে কম্পাস পাওয়া যায়নি; নিচের ডিগ্রি দেখে দিক মিলিয়ে নিন।" : null)), 2500);
  }

  if (!pos) return null;
  const bearing = qiblaBearing(pos.lat, pos.lng);
  const needle = heading == null ? bearing : (bearing - heading + 360) % 360;
  const aligned = heading != null && (needle < 4 || needle > 356);

  return (
    <div className="surface mx-auto max-w-md overflow-hidden text-center">
      <div className="px-5 pb-2 pt-5">
        <p className="text-sm text-muted-foreground">{pos.name}</p>
        <p className="mt-1 text-3xl font-bold text-[#0d3550]">{toBnDigits(bearing.toFixed(1))}°</p>
        <p className="text-sm text-muted-foreground">উত্তর দিক থেকে ঘড়ির কাঁটার দিকে · কাবা থেকে {toBnDigits(Math.round(distanceKm(pos.lat, pos.lng)).toLocaleString("en-IN"))} কিমি</p>
      </div>
      <div className="relative mx-auto my-4 size-64">
        <div className="absolute inset-0 rounded-full border-[10px] border-[#e7f3fa] bg-white" style={{ transform: `rotate(${heading == null ? 0 : -heading}deg)`, transition: "transform .2s" }}>
          {["উ", "পূ", "দ", "প"].map((l, k) => <span key={l} className="absolute left-1/2 top-1/2 text-sm font-bold text-[#0d3550]" style={{ transform: `rotate(${k * 90}deg) translateY(-104px) rotate(${-k * 90}deg) translate(-50%,-50%)` }}>{l}</span>)}
        </div>
        <div className="absolute inset-0" style={{ transform: `rotate(${needle}deg)`, transition: "transform .2s" }}>
          <div className="absolute left-1/2 top-4 h-[45%] w-1.5 -translate-x-1/2 rounded-full bg-gradient-to-b from-[#e6b740] to-[#c38b1e]" />
          <div className="absolute left-1/2 top-1 grid size-9 -translate-x-1/2 place-items-center rounded-lg bg-[#1d2a33] text-[10px] font-bold text-[#e6b740]">কাবা</div>
        </div>
        <span className="absolute left-1/2 top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary ring-4 ring-white" />
      </div>
      {aligned && <p className="mb-2 font-bold text-[#1f6b45]">আপনি কিবলার দিকে আছেন</p>}
      <div className="flex flex-wrap justify-center gap-2 px-5 pb-5">
        <button type="button" onClick={startCompass} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white"><Compass className="size-4" />কম্পাস চালু করুন</button>
        <button type="button" onClick={locate} className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold hover:border-primary"><LocateFixed className="size-4" />বর্তমান অবস্থান</button>
      </div>
      {msg && <p className="px-5 pb-4 text-sm text-[#a1352b]">{msg}</p>}
      <p className="border-t bg-[#f7f9fb] px-5 py-3 text-xs text-muted-foreground">ফোন সমতল রেখে ধরুন। কাছাকাছি লোহা বা চুম্বক থাকলে কম্পাস ভুল দেখাতে পারে।</p>
    </div>
  );
}
