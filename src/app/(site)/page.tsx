import Link from "next/link";
import { siteConfig } from "@/config/site";
import { getHomepageData } from "@/lib/content";
import { getDailyAmal, getHomeFeed, getSiteStats } from "@/lib/home-feed";
import { FeedCard } from "@/components/home/feed/feed-card";
import { PrayerNow } from "@/components/home/prayer-now";
import { DailyAmal } from "@/components/home/daily-amal";
import { SearchTrigger } from "@/components/search/open-search";
import { SectionIcon } from "@/components/layout/nav-icons";
import { toBnDigits } from "@/lib/utils";
import { upcomingEvents } from "@/lib/islamic-events";
import { listLectures } from "@/lib/library";
import { Tasbih } from "@/components/tools/tasbih";
import { CalendarDays, PlayCircle } from "lucide-react";

/** Refreshed every 5 minutes and immediately when content is published. */
export const revalidate = 300;

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: siteConfig.nameBn,
  alternateName: siteConfig.name,
  url: siteConfig.url,
  inLanguage: "bn",
  potentialAction: {
    "@type": "SearchAction",
    target: `${siteConfig.url}/search?q={search_term_string}`,
    "query-input": "required name=search_term_string",
  },
};

const SECTIONS = [
  { label: "আল কুরআন", href: "/quran" },
  { label: "হাদীস", href: "/hadith" },
  { label: "প্রশ্নোত্তর", href: "/qa" },
  { label: "নামাজের সময়", href: "/prayer-times" },
  { label: "নামাজ শিক্ষা", href: "/salat" },
  { label: "দু'আ ও যিকির", href: "/dua" },
  { label: "প্রবন্ধ", href: "/articles" },
  { label: "অডিও-ভিডিও", href: "/lectures" },
  { label: "সীরাত", href: "/seerah" },
  { label: "জীবনী", href: "/biography" },
  { label: "লাইব্রেরি", href: "/library" },
  { label: "যাকাত হিসাব", href: "/zakat" },
  { label: "মিরাছ হিসাব", href: "/mirath" },
  { label: "তাসবীহ", href: "/tasbih" },
  { label: "কিবলা", href: "/qibla" },
  { label: "প্রশ্ন করুন", href: "/ask" },
];

const POPULAR = [
  { label: "আয়াতুল কুরসী", href: "/quran/2#a-255" },
  { label: "সূরা ইয়াসীন", href: "/quran/36" },
  { label: "সকাল-সন্ধ্যার যিকির", href: "/dua" },
  { label: "সূরা মুলক", href: "/quran/67" },
];

export default async function HomePage() {
  const [feed, amal, data, site, lectures] = await Promise.all([getHomeFeed(10), getDailyAmal(), getHomepageData(), getSiteStats(), listLectures(undefined, 4).catch(() => [])]);
  const events = upcomingEvents(new Date(), 4);
  const topics = (data?.questionCategories ?? []).slice(0, 10);
  const figures = [
    { n: site.ayahs, label: `আয়াত, ${toBnDigits(site.surahs)}টি সূরা` },
    { n: site.hadiths, label: `হাদীস, ${toBnDigits(site.hadithBooks)}টি কিতাবসহ` },
    { n: site.questions, label: "প্রশ্নের উত্তর" },
    { n: site.articles, label: "প্রবন্ধ" },
  ];

  return (
    <div className="pb-4">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Hero */}
      <section className="hero-light border-b border-[#e1ecf3]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 pb-8 pt-8 sm:pb-10 sm:pt-10 lg:grid-cols-[minmax(0,1fr)_460px] lg:gap-x-12 lg:gap-y-6 lg:pb-14 lg:pt-14">
          <div className="text-center lg:col-start-1 lg:row-start-1 lg:self-end lg:text-left">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#dbe7ef] bg-white px-4 py-1.5 text-[13px] font-medium text-[#0d3550] shadow-[0_1px_2px_rgba(0,0,0,0.1)]">
              <span className="size-2 rounded-full bg-[#2f9e6b]" aria-hidden />
              নির্ভরযোগ্য সূত্রে ইসলামী জ্ঞান
            </p>
            <h1 className="mt-5 text-[clamp(32px,9vw,58px)] font-bold leading-[1.28] text-[#0d3550]">
              <span className="block">ইসলামী জ্ঞানের আলোয়</span>
              <span className="relative inline-block text-primary">
                জীবনের পাথেয়
                <svg aria-hidden viewBox="0 0 200 12" preserveAspectRatio="none" className="absolute -bottom-1 left-0 h-2.5 w-full text-[#e6b740]">
                  <path d="M3 8c50-6 140-7 194-2" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
                </svg>
              </span>
              <span className="sr-only">: {siteConfig.nameBn}</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-muted-foreground sm:text-[17px] lg:mx-0">
              কুরআন, সহীহ হাদীস, আলেমদের উত্তর দেওয়া মাসআলা ও প্রবন্ধ, নামাজের সময়, দু&apos;আ ও আরও অনেক কিছু, এক জায়গায়।
            </p>
          </div>

          <PrayerNow className="mx-auto w-full max-w-xl lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-w-none lg:self-center" />

          <div className="mx-auto w-full max-w-xl lg:col-start-1 lg:row-start-2 lg:mx-0 lg:self-start">
            <SearchTrigger
              placeholder="কুরআন, হাদীস বা যেকোনো বিষয় খুঁজুন"
              className="flex h-14 cursor-text items-center rounded-full border border-[#dbe7ef] bg-white p-1.5 text-left shadow-[0_1px_2px_rgba(0,0,0,0.1)] outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
            />
            <div className="-mx-4 mt-3 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden">
              <p className="mx-auto flex w-max items-center gap-1 whitespace-nowrap text-[12px] sm:gap-2 sm:text-[13px] lg:mx-0">
                <span className="hidden text-muted-foreground sm:inline">জনপ্রিয়:</span>
                {POPULAR.map((p) => (
                  <Link key={p.href} href={p.href} className="rounded-full border border-[#dbe7ef] bg-white px-2 py-1 text-[#0d3550] hover:border-primary hover:text-primary sm:px-3">{p.label}</Link>
                ))}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Sections */}
      <section aria-labelledby="sections-title" className="mx-auto max-w-6xl px-3 pt-5 sm:px-4 sm:pt-7">
        <h2 id="sections-title" className="sr-only">বিভাগসমূহ</h2>
        <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 sm:gap-3 lg:gap-4">
          {SECTIONS.map((s) => (
            <li key={s.href}>
              <Link href={s.href} className="group flex h-full flex-col items-center gap-2.5 rounded-2xl border border-[#e1ebf2] bg-white px-2 pb-3.5 pt-4 text-center transition-shadow hover:border-primary/30 hover:shadow-[0_2px_6px_rgba(0,0,0,0.1)]">
                <SectionIcon href={s.href} className="size-12 transition-transform group-hover:scale-105 lg:size-14" />
                <span className="text-[13.5px] font-semibold leading-tight text-[#0d3550] sm:text-[14.5px]">{s.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="edge-mobile mx-auto mt-3 grid max-w-6xl grid-cols-1 gap-3 sm:mt-5 sm:px-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-5">
        <div className="min-w-0 space-y-3 sm:space-y-5">
          <DailyAmal data={amal} />

          {lectures.length > 0 && (
            <section aria-labelledby="lec-title" className="surface px-4 py-4 sm:px-6">
              <div className="flex items-center justify-between">
                <h2 id="lec-title" className="text-xl font-bold text-[#0d3550]">অডিও-ভিডিও</h2>
                <Link href="/lectures" className="text-sm font-semibold text-primary hover:underline">সব দেখুন</Link>
              </div>
              <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {lectures.map((l) => (
                  <li key={l.id}>
                    <Link href={`/lectures/${l.slug}`} className="flex items-center gap-3 rounded-xl border border-[#e7eef3] p-3 hover:border-primary/40">
                      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#e7f3fa] text-primary"><PlayCircle className="size-6" aria-hidden /></span>
                      <span className="min-w-0"><span className="line-clamp-2 text-[15px] font-semibold leading-snug">{l.title}</span>{l.speaker && <span className="block truncate text-xs text-muted-foreground">{l.speaker}</span>}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Latest */}
          <section aria-labelledby="latest-title" className="space-y-2 sm:space-y-3">
            <div className="flex items-center justify-between px-4 sm:px-1">
              <h2 id="latest-title" className="text-xl font-bold text-[#0d3550]">সাম্প্রতিক প্রকাশনা</h2>
              <Link href="/qa" className="text-sm font-semibold text-primary hover:underline">সব দেখুন</Link>
            </div>
            {feed.length ? (
              feed.map((item) => <FeedCard key={`${item.kind}-${item.id}`} item={item} />)
            ) : (
              <p className="surface px-4 py-10 text-center text-sm text-muted-foreground">নতুন প্রশ্নোত্তর ও প্রবন্ধ শীঘ্রই প্রকাশিত হবে।</p>
            )}
            <div className="grid grid-cols-2 gap-3 px-3 sm:px-0">
              <Link href="/qa" className="surface py-2.5 text-center text-sm font-semibold text-primary hover:bg-secondary">সব প্রশ্নোত্তর</Link>
              <Link href="/articles" className="surface py-2.5 text-center text-sm font-semibold text-primary hover:bg-secondary">সব প্রবন্ধ</Link>
            </div>
          </section>
        </div>

        <aside className="min-w-0 space-y-3 sm:space-y-5">
          {/* Ask */}
          <section aria-labelledby="ask-title" className="surface overflow-hidden">
            <div className="flex gap-3 px-4 pt-4 sm:px-5">
              <SectionIcon href="/ask" className="size-12" />
              <div>
                <h2 id="ask-title" className="text-lg font-bold leading-snug text-[#0d3550]">আপনার প্রশ্ন আলেমগণকে করুন</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">দলিলসহ উত্তর দেন অভিজ্ঞ আলেমগণ। চাইলে প্রশ্ন গোপন রাখতে পারবেন।</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 px-4 pb-4 pt-3 sm:px-5">
              <Link href="/ask" className="rounded-full bg-primary py-2 text-center text-sm font-semibold text-white hover:bg-primary/90">প্রশ্ন করুন</Link>
              <Link href="/qa" className="rounded-full border border-primary py-2 text-center text-sm font-semibold text-primary hover:bg-secondary">উত্তরগুলো দেখুন</Link>
            </div>
          </section>

          {/* Upcoming Islamic days */}
          {events.length > 0 && (
            <section aria-labelledby="ev-title" className="surface px-4 py-4 sm:px-5">
              <h2 id="ev-title" className="flex items-center gap-2 text-base font-bold text-[#0d3550]"><CalendarDays className="size-5 text-primary" aria-hidden />আসন্ন ইসলামী দিবস</h2>
              <ul className="mt-3 space-y-2">
                {events.map((e) => (
                  <li key={e.name} className="flex items-center gap-3 rounded-xl bg-[#f6f9fb] px-3 py-2.5">
                    <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white text-center leading-tight ring-1 ring-[#e3ebf1]">
                      <span><span className="block text-base font-bold text-primary">{toBnDigits(e.days)}</span><span className="block text-[10px] text-muted-foreground">{e.days === 0 ? "আজ" : "দিন বাকি"}</span></span>
                    </span>
                    <span className="min-w-0"><span className="block font-semibold text-[#0d3550]">{e.name}</span><span className="block truncate text-xs text-muted-foreground">{e.hijri} · {e.date}</span></span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[11px] text-muted-foreground">চাঁদ দেখার ওপর নির্ভর করে এক দিন আগে-পরে হতে পারে।</p>
            </section>
          )}

          <section aria-labelledby="tasbih-title">
            <h2 id="tasbih-title" className="sr-only">তাসবীহ</h2>
            <Tasbih compact />
          </section>

          {/* Figures */}
          <section aria-labelledby="figures-title" className="surface px-4 py-4 sm:px-5">
            <h2 id="figures-title" className="text-base font-bold text-[#0d3550]">যাদুল মুসলিমে এখন</h2>
            <dl className="mt-3 grid grid-cols-2 gap-2">
              {figures.map((f) => (
                <div key={f.label} className="rounded-xl bg-[#f3f7fa] px-3 py-2.5">
                  <dd className="text-xl font-bold tabular-nums text-primary">{toBnDigits(f.n.toLocaleString("en-IN"))}</dd>
                  <dt className="text-xs text-muted-foreground">{f.label}</dt>
                </div>
              ))}
            </dl>
          </section>

          {topics.length > 0 && (
            <nav aria-labelledby="topics-title" className="surface px-4 py-4 sm:px-5">
              <h2 id="topics-title" className="text-base font-bold text-[#0d3550]">প্রশ্নের বিষয়</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {topics.map((t) => (
                  <li key={t.slug}>
                    <Link href={`/qa?category=${t.slug}`} className="block rounded-full border px-3 py-1 text-[13px] hover:border-primary hover:text-primary">{t.name_bn}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </aside>
      </div>
    </div>
  );
}
