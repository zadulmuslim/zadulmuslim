import Link from "next/link";
import { siteConfig } from "@/config/site";
import { getHomepageData } from "@/lib/content";
import { getDailyAmal, getHomeFeed } from "@/lib/home-feed";
import { FeedCard } from "@/components/home/feed/feed-card";
import { PrayerNow } from "@/components/home/prayer-now";
import { DailyAmal } from "@/components/home/daily-amal";
import { SearchTrigger } from "@/components/search/open-search";
import { SectionIcon } from "@/components/layout/nav-icons";
import { toBnDigits } from "@/lib/utils";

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
  { label: "দু'আ ও যিকির", href: "/dua" },
  { label: "প্রবন্ধ", href: "/articles" },
  { label: "অডিও-ভিডিও", href: "/lectures" },
  { label: "সীরাত", href: "/seerah" },
  { label: "জীবনী", href: "/biography" },
  { label: "লাইব্রেরি", href: "/library" },
  { label: "যাকাত হিসাব", href: "/zakat" },
  { label: "প্রশ্ন করুন", href: "/ask" },
];

const POPULAR = [
  { label: "আয়াতুল কুরসী", href: "/quran/2#a-255" },
  { label: "সূরা ইয়াসীন", href: "/quran/36" },
  { label: "সকাল-সন্ধ্যার যিকির", href: "/dua" },
  { label: "সূরা মুলক", href: "/quran/67" },
];

export default async function HomePage() {
  const [feed, amal, data] = await Promise.all([getHomeFeed(10), getDailyAmal(), getHomepageData()]);
  const stats = data?.stats;
  const topics = (data?.questionCategories ?? []).slice(0, 10);
  const figures = [
    { n: 6236, label: "আয়াত, অনুবাদসহ" },
    { n: 1925, label: "সহীহ ও হাসান হাদীস" },
    { n: stats?.questions ?? 0, label: "প্রশ্নের উত্তর" },
    { n: stats?.articles ?? 0, label: "প্রবন্ধ" },
  ];

  return (
    <div className="pb-4">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Hero */}
      <section className="cover-band relative">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-9 sm:pb-12 sm:pt-12 lg:pb-16 lg:pt-16">
          <div className="mx-auto max-w-3xl text-center text-white">
            <h1 className="text-[clamp(30px,8.6vw,58px)] font-bold leading-[1.3]">
              <span className="block">ইসলামী জ্ঞানের আলোয়</span>
              <span className="block text-[#f3cf8c]">জীবনের পাথেয়</span>
              <span className="sr-only">: {siteConfig.nameBn}</span>
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-[15px] sm:max-w-2xl leading-relaxed text-white/80 sm:text-[17px]">
              কুরআন, সহীহ হাদীস, আলেমদের উত্তর দেওয়া মাসআলা ও প্রবন্ধ, এক জায়গায়, নির্ভরযোগ্য সূত্রসহ।
            </p>
            <SearchTrigger
              placeholder="আয়াত, হাদীস, মাসআলা খুঁজুন"
              className="mx-auto mt-6 flex h-12 max-w-xl cursor-text items-center rounded-full bg-white p-1 text-left shadow-lg outline-none ring-white/40 focus-visible:ring-4 sm:h-14"
            />
            <div className="-mx-4 mt-3 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <p className="mx-auto flex w-max items-center gap-1 whitespace-nowrap text-[12.5px] sm:gap-2 sm:text-[13px]">
                <span className="hidden text-white/70 sm:inline">জনপ্রিয়:</span>
                {POPULAR.map((p) => (
                  <Link key={p.href} href={p.href} className="rounded-full bg-white/10 px-2 py-1 text-white ring-1 ring-white/20 hover:bg-white/20 sm:px-3">{p.label}</Link>
                ))}
              </p>
            </div>
          </div>
          <div className="mx-auto mt-7 max-w-xl sm:mt-9">
            <PrayerNow />
          </div>
        </div>
      </section>

      {/* Sections */}
      <section aria-labelledby="sections-title" className="mx-auto max-w-6xl px-0 sm:px-4">
        <div className="surface relative -mt-4 rounded-none border-x-0 px-3 py-5 sm:-mt-6 sm:rounded-2xl sm:border-x sm:px-6">
          <h2 id="sections-title" className="sr-only">বিভাগসমূহ</h2>
          <ul className="grid grid-cols-4 gap-x-1 gap-y-4 sm:grid-cols-6 sm:gap-3">
            {SECTIONS.map((s) => (
              <li key={s.href}>
                <Link href={s.href} className="group flex flex-col items-center gap-2 rounded-xl px-1 py-2 text-center hover:bg-secondary">
                  <span className="grid size-14 place-items-center rounded-2xl bg-[#f3f7fa] ring-1 ring-[#e3ebf1] transition-transform group-hover:-translate-y-0.5 sm:size-16">
                    <SectionIcon href={s.href} className="size-9 sm:size-10" />
                  </span>
                  <span className="text-[12.5px] font-medium leading-tight sm:text-sm">{s.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="edge-mobile mx-auto mt-3 grid max-w-6xl gap-3 sm:mt-5 sm:px-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-5">
        <div className="min-w-0 space-y-3 sm:space-y-5">
          <DailyAmal data={amal} />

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

        <aside className="space-y-3 sm:space-y-5">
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

          {/* Figures */}
          <section aria-labelledby="figures-title" className="surface px-4 py-4 sm:px-5">
            <h2 id="figures-title" className="text-base font-bold text-[#0d3550]">যাদুল মুসলিমে এখন</h2>
            <dl className="mt-3 grid grid-cols-2 gap-2">
              {figures.map((f) => (
                <div key={f.label} className="rounded-xl bg-[#f3f7fa] px-3 py-2.5">
                  <dd className="text-xl font-bold tabular-nums text-primary">{toBnDigits(f.n)}</dd>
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
