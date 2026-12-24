import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { ViewerProvider } from "@/components/layout/viewer";
import { NotFoundHelper } from "@/components/layout/not-found-helper";
import { SectionIcon } from "@/components/layout/nav-icons";

export const metadata: Metadata = { title: "পৃষ্ঠাটি পাওয়া যায়নি", robots: { index: false } };

const POPULAR = [
  { label: "আল কুরআন", href: "/quran" },
  { label: "হাদীস", href: "/hadith" },
  { label: "প্রশ্নোত্তর", href: "/qa" },
  { label: "নামাজ শিক্ষা", href: "/salat" },
  { label: "নামাজের সময়", href: "/prayer-times" },
  { label: "দু'আ ও যিকির", href: "/dua" },
  { label: "প্রবন্ধ", href: "/articles" },
  { label: "সীরাত", href: "/seerah" },
];

/** A lamp with a small crescent: the page lost its way, the lamp shows it back. */
function Lantern() {
  return (
    <svg viewBox="0 0 200 170" className="mx-auto h-36 w-auto sm:h-44" aria-hidden>
      <ellipse cx="100" cy="160" rx="70" ry="6" fill="#d9e2e8" />
      <path d="M100 6v16" stroke="#0d3550" strokeWidth="3" strokeLinecap="round" />
      <circle cx="100" cy="6" r="4" fill="#e6b740" stroke="#0d3550" strokeWidth="2" />
      <path d="M78 34c4-9 13-13 22-13s18 4 22 13z" fill="#0b5f8a" stroke="#0d3550" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M74 34h52l-4 8H78z" fill="#e6b740" stroke="#0d3550" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M80 42h40l6 74H74z" fill="#fdf4e1" stroke="#0d3550" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M100 42v74M87 42l-3 74M113 42l3 74" stroke="#0d3550" strokeWidth="1.5" opacity=".35" />
      <ellipse cx="100" cy="84" rx="16" ry="22" fill="#f6c453" opacity=".55" />
      <path d="M100 70c6 7 7 13 3 19-2 3-6 3-8 0-4-6-1-12 5-19z" fill="#e6923a" stroke="#0d3550" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M70 116h60l-6 12H76z" fill="#0b5f8a" stroke="#0d3550" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M150 52a14 14 0 1 0 10 24 11 11 0 0 1-10-24z" fill="#e6b740" stroke="#0d3550" strokeWidth="2" />
      <circle cx="44" cy="40" r="2.5" fill="#e6b740" /><circle cx="164" cy="22" r="2" fill="#0b5f8a" /><circle cx="36" cy="98" r="2" fill="#0b5f8a" />
      <text x="16" y="150" fontSize="34" fontWeight="700" fill="#0b5f8a" opacity=".14" fontFamily="var(--font-sans)">৪০৪</text>
    </svg>
  );
}

export default function NotFound() {
  return (
    <ViewerProvider>
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main id="main" className="flex-1">
          <section className="mx-auto max-w-2xl px-4 py-10 text-center sm:py-14">
            <Lantern />
            <p className="mt-4 text-sm font-semibold text-[#b07d22]">ত্রুটি ৪০৪</p>
            <h1 className="mt-1 text-[clamp(26px,6vw,36px)] font-bold text-[#0d3550]">পৃষ্ঠাটি খুঁজে পাওয়া যায়নি</h1>
            <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-muted-foreground">লিংকটি হয়তো ভুল টাইপ হয়েছে, অথবা পৃষ্ঠাটি সরিয়ে নেওয়া হয়েছে। নিচে খুঁজে দেখুন বা জনপ্রিয় বিভাগগুলো থেকে বেছে নিন।</p>
            <NotFoundHelper />
          </section>
          <section aria-labelledby="nf-popular" className="mx-auto max-w-4xl px-4 pb-14">
            <h2 id="nf-popular" className="mb-3 text-center text-lg font-bold text-[#0d3550]">জনপ্রিয় বিভাগ</h2>
            <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {POPULAR.map((s) => (
                <li key={s.href}>
                  <Link href={s.href} className="surface flex items-center gap-3 p-3 transition-shadow hover:shadow-[0_2px_6px_rgba(0,0,0,0.1)]">
                    <SectionIcon href={s.href} className="size-9" />
                    <span className="text-[15px] font-semibold text-[#0d3550]">{s.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </main>
        <SiteFooter />
      </div>
    </ViewerProvider>
  );
}
