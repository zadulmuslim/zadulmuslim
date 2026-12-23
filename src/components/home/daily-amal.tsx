"use client";
import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { DailyAmal as Data } from "@/lib/home-feed";

const TABS = [
  { key: "ayah", label: "আয়াত", more: "কুরআন পড়ুন", moreHref: "/quran" },
  { key: "hadith", label: "হাদীস", more: "সব হাদীস", moreHref: "/hadith" },
  { key: "dua", label: "দু'আ", more: "সব দু'আ ও যিকির", moreHref: "/dua" },
  { key: "masala", label: "মাসআলা", more: "সব প্রশ্নোত্তর", moreHref: "/qa" },
  { key: "article", label: "প্রবন্ধ", more: "সব প্রবন্ধ", moreHref: "/articles" },
] as const;

/** "আজকের আমল": one ayah, hadith, du'a, masala and article for today, in tabs. */
export function DailyAmal({ data }: { data: Data }) {
  const tabs = TABS.filter((t) => data[t.key]);
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>(tabs[0]?.key ?? "ayah");
  const cur = TABS.find((t) => t.key === tab)!;
  const pick = data[tab];
  if (!tabs.length) return null;

  return (
    <section aria-labelledby="amal-title" className="surface overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4 sm:px-6">
        <h2 id="amal-title" className="text-xl font-bold text-[#0d3550]">আজকের আমল</h2>
        <p className="text-xs text-muted-foreground">প্রতিদিন নতুন, সবার জন্য একই</p>
      </div>
      <div role="tablist" aria-label="আজকের আমল" className="mt-3 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:px-6">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={tab === t.key}
            aria-controls="amal-panel"
            onClick={() => setTab(t.key)}
            className={cn(
              "shrink-0 rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors",
              tab === t.key ? "border-primary bg-primary text-white" : "border-border bg-card text-foreground/80 hover:border-primary/40 hover:text-primary",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      {pick && (
        <article id="amal-panel" role="tabpanel" className="px-4 pb-5 pt-4 sm:px-6">
          <h3 className="text-lg font-semibold leading-snug">{pick.title}</h3>
          {pick.arabic && (
            <p lang="ar" dir="rtl" className="mt-3 line-clamp-4 rounded-xl bg-[#fbf9f3] px-4 py-3 font-quran text-[22px] leading-[2.1] text-foreground">
              {pick.arabic}
            </p>
          )}
          <p className="mt-3 text-[15.5px] leading-[1.85] text-foreground/90">{pick.body}</p>
          {pick.source && <p className="mt-2 text-[13px] text-[#8a5f14]">{pick.source}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={pick.href} className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary/90">বিস্তারিত পড়ুন</Link>
            <Link href={cur.moreHref} className="rounded-full border border-primary px-5 py-2 text-sm font-semibold text-primary hover:bg-secondary">{cur.more}</Link>
          </div>
        </article>
      )}
    </section>
  );
}
