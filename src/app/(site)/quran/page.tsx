import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { SurahList } from "@/components/quran/surah-list";
import { QuranSearch } from "@/components/quran/quran-search";
import { QuranSources } from "@/components/quran/sources";
import { getSurahs } from "@/lib/quran";
import { QURAN_TOPICS } from "@/data/quran-topics";
import { cn, toBnDigits } from "@/lib/utils";

export const metadata: Metadata = {
  title: "আল কুরআন – অনুবাদ, তাফসীর ও তেলাওয়াত",
  description: "১১৪টি সূরা: আরবি মূল পাঠ, একাধিক বাংলা অনুবাদ, তাফসীর, আয়াতভিত্তিক তেলাওয়াত, মুখস্থ যাচাই ও বিষয়ভিত্তিক আয়াত।",
  alternates: { canonical: "/quran" },
};

export default async function QuranPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const topics = (await searchParams).tab === "topics";
  const surahs = await getSurahs();
  return (
    <section className="mx-auto max-w-6xl px-4 py-4 md:py-6">
      <Breadcrumbs items={[{ label: "হোম", href: "/" }, { label: "আল কুরআন" }]} />
      <div className="cover-band relative -mx-4 overflow-hidden px-4 pb-16 pt-10 text-center text-white sm:mx-0 sm:rounded-3xl sm:pb-20">
        <p lang="ar" dir="rtl" className="font-quran text-2xl text-[#f3cf8c]">ٱلْقُرْءَانُ ٱلْكَرِيمُ</p>
        <h1 className="mt-1 text-[clamp(30px,7vw,46px)] font-bold">আল কুরআন</h1>
        <p className="mx-auto mt-1 max-w-xl text-[15px] text-white/80">{toBnDigits(surahs.length || 114)}টি সূরা · অনুবাদ, তাফসীর ও তেলাওয়াত</p>
        <QuranSearch className="mx-auto mt-6 max-w-2xl text-left" />
      </div>
      <nav aria-label="কুরআন দেখার ধরন" className="relative z-10 mx-auto -mt-8 flex w-fit gap-1 rounded-full border bg-white p-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.1)]">
        <Link href="/quran" aria-current={!topics ? "page" : undefined} className={cn("rounded-full px-6 py-2.5 text-[15px] font-bold sm:px-8", !topics ? "bg-primary text-white" : "text-[#0d3550] hover:bg-secondary")}>সূরাসমূহ</Link>
        <Link href="/quran?tab=topics" aria-current={topics ? "page" : undefined} className={cn("rounded-full px-6 py-2.5 text-[15px] font-bold sm:px-8", topics ? "bg-primary text-white" : "text-[#0d3550] hover:bg-secondary")}>বিষয়ভিত্তিক</Link>
      </nav>

      <div className="mt-6">
        {!topics ? (
          <SurahList surahs={surahs} />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {QURAN_TOPICS.map((t, i) => (
              <li key={t.slug}>
                <Link href={`/quran/topic/${t.slug}`} className="flex h-full items-center gap-4 rounded-2xl border border-[#e1ebf2] bg-white p-4 transition-shadow hover:border-primary/30 hover:shadow-[0_2px_6px_rgba(0,0,0,0.1)]">
                  <span className="grid size-11 shrink-0 rotate-45 place-items-center rounded-xl bg-[#fbf3e2]"><span className="-rotate-45 text-sm font-bold text-[#7a520f]">{toBnDigits(i + 1)}</span></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16px] font-bold text-[#0d3550]">{t.name}</span>
                    <span className="block truncate text-sm text-muted-foreground">{t.about}</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-[#e7f3fa] px-2.5 py-0.5 text-xs font-semibold text-primary">{toBnDigits(t.refs.reduce((n, [, a, b]) => n + (b ? b - a + 1 : 1), 0))} আয়াত</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <QuranSources className="mt-10" />
    </section>
  );
}
