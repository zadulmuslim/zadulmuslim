"use client";

import { useEffect, useState } from "react";
import { Home, RotateCw } from "lucide-react";

const LINKS = [
  { label: "আল কুরআন", href: "/quran" },
  { label: "হাদীস", href: "/hadith" },
  { label: "নামাজ শিক্ষা", href: "/salat" },
  { label: "দু'আ ও যিকির", href: "/dua" },
  { label: "নামাজের সময়", href: "/prayer-times" },
  { label: "তাসবীহ", href: "/tasbih" },
];

/** A lamp whose flame flickers out: something went wrong, but the way back is lit. */
function Lamp() {
  return (
    <svg viewBox="0 0 200 170" className="mx-auto h-32 w-auto sm:h-40" aria-hidden>
      <ellipse cx="100" cy="160" rx="70" ry="6" fill="#d9e2e8" />
      <path d="M100 6v16" stroke="#0d3550" strokeWidth="3" strokeLinecap="round" />
      <circle cx="100" cy="6" r="4" fill="#e6b740" stroke="#0d3550" strokeWidth="2" />
      <path d="M78 34c4-9 13-13 22-13s18 4 22 13z" fill="#0b5f8a" stroke="#0d3550" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M74 34h52l-4 8H78z" fill="#e6b740" stroke="#0d3550" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M80 42h40l6 74H74z" fill="#eef3f6" stroke="#0d3550" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M100 42v74M87 42l-3 74M113 42l3 74" stroke="#0d3550" strokeWidth="1.5" opacity=".3" />
      <path d="M96 92c2-4 6-5 8-2" stroke="#8494a0" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M100 86c-3-6 1-10 5-14M104 80c3-3 2-7 0-9" stroke="#b9c7d1" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M70 116h60l-6 12H76z" fill="#0b5f8a" stroke="#0d3550" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M150 52a14 14 0 1 0 10 24 11 11 0 0 1-10-24z" fill="#e6b740" stroke="#0d3550" strokeWidth="2" />
    </svg>
  );
}

/**
 * Shown when a page fails on the server (for example when the database is
 * briefly unavailable). Needs nothing from the database, so it always renders.
 */
export function ErrorScreen({ digest, onRetry }: { digest?: string; onRetry: () => void }) {
  const [path, setPath] = useState("");
  const [tries, setTries] = useState(0);
  useEffect(() => setPath(location.pathname), []);
  return (
    <section className="mx-auto max-w-xl px-4 py-12 text-center sm:py-16">
      <Lamp />
      <h1 className="mt-6 text-[clamp(22px,5vw,28px)] font-bold text-[#0d3550]">পাতাটি এই মুহূর্তে খোলা যাচ্ছে না</h1>
      <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-[#4a5a65]">
        সার্ভারে সাময়িক একটি সমস্যা হয়েছে। এতে আপনার কোনো তথ্য হারায়নি। একটু পর আবার চেষ্টা করুন, ইনশাআল্লাহ ঠিক হয়ে যাবে।
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button type="button" onClick={() => { setTries((t) => t + 1); onRetry(); }} className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0b5f8a] px-6 text-[15px] font-semibold text-white hover:bg-[#094e72]">
          <RotateCw className="size-4" aria-hidden />আবার চেষ্টা করুন
        </button>
        <a href="/" className="inline-flex h-11 items-center gap-2 rounded-full border border-[#cfd8de] bg-white px-6 text-[15px] font-semibold text-[#0d3550] hover:border-[#0b5f8a]">
          <Home className="size-4" aria-hidden />হোম পেজ
        </a>
      </div>
      {tries > 0 && <p className="mt-3 text-[13px] text-[#7a520f]">এখনো খুলছে না? কিছুক্ষণ পর আবার আসুন; সমস্যাটি আমাদের জানা আছে।</p>}

      <div className="mt-10 rounded-2xl border border-[#dfe6eb] bg-white p-5 text-left">
        <p className="text-[14px] font-semibold text-[#0d3550]">এর মধ্যে এগুলো দেখতে পারেন</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {LINKS.map((l) => <a key={l.href} href={l.href} className="rounded-full bg-[#eef3f6] px-3.5 py-1.5 text-[14px] text-[#0d3550] hover:bg-[#e7f3fa] hover:text-[#0b5f8a]">{l.label}</a>)}
        </div>
      </div>
      <p className="mt-6 text-[12.5px] text-[#6b7a85]">
        বারবার এমন হলে <a href={`/contact?topic=technical&page=${encodeURIComponent(path)}`} className="font-semibold text-[#0b5f8a] hover:underline">আমাদের জানান</a>
        {digest && <> · ত্রুটি কোড <span dir="ltr" className="font-mono">{digest}</span></>}
      </p>
    </section>
  );
}
