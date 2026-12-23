import Link from "next/link";
import { siteConfig, legalLinks } from "@/config/site";
import { getHomepageData } from "@/lib/content";
import { getDailyAyah, getHomeFeed } from "@/lib/home-feed";
import { IdentityCard } from "@/components/home/feed/identity-card";
import { Composer } from "@/components/home/feed/composer";
import { FeedCard } from "@/components/home/feed/feed-card";
import { TodayCard } from "@/components/home/feed/today-card";
import { iconFor } from "@/components/layout/nav-icons";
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
  { label: "কুরআন", href: "/quran" },
  { label: "হাদীস", href: "/hadith" },
  { label: "সীরাত", href: "/seerah" },
  { label: "জীবনী", href: "/biography" },
  { label: "দু'আ", href: "/dua" },
  { label: "বয়ান", href: "/lectures" },
  { label: "লাইব্রেরি", href: "/library" },
  { label: "যাকাত হিসাব", href: "/zakat" },
];

export default async function HomePage() {
  const [feed, ayah, data] = await Promise.all([getHomeFeed(14), getDailyAyah(), getHomepageData()]);
  const topics = (data?.questionCategories ?? []).slice(0, 8);
  const stats = data?.stats;

  return (
    <div className="edge-mobile mx-auto max-w-6xl px-0 py-2 sm:px-4 sm:py-4 md:py-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <h1 className="sr-only">{siteConfig.nameBn}: {siteConfig.tagline}</h1>

      <div className="grid gap-4 md:grid-cols-[220px_minmax(0,1fr)] lg:grid-cols-[220px_minmax(0,1fr)_300px] xl:gap-6">
        {/* Left rail */}
        <aside className="hidden space-y-3 md:block">
          <IdentityCard />
          <nav aria-labelledby="sections-title" className="surface py-2">
            <h2 id="sections-title" className="px-4 pb-1 pt-1 text-xs font-semibold text-muted-foreground">বিভাগ</h2>
            <ul>
              {SECTIONS.map((s) => {
                const Icon = iconFor(s.href);
                return (
                  <li key={s.href}>
                    <Link href={s.href} className="flex items-center gap-2.5 px-4 py-1.5 text-sm font-medium hover:bg-muted">
                      <Icon className="size-4 text-muted-foreground" aria-hidden />{s.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          {topics.length > 0 && (
            <nav aria-labelledby="topics-title" className="surface px-4 py-3">
              <h2 id="topics-title" className="text-xs font-semibold text-muted-foreground">প্রশ্নের বিষয়</h2>
              <ul className="mt-1.5 space-y-1 text-sm">
                {topics.map((t) => (
                  <li key={t.slug}><Link href={`/qa?category=${t.slug}`} className="text-foreground/90 hover:text-primary hover:underline">{t.name_bn}</Link></li>
                ))}
              </ul>
              <Link href="/qa" className="mt-2 inline-block text-sm font-semibold text-primary hover:underline">সব বিষয়</Link>
            </nav>
          )}
        </aside>

        {/* Feed */}
        <section className="min-w-0 space-y-2 sm:space-y-3" aria-label="সাম্প্রতিক প্রশ্নোত্তর ও প্রবন্ধ">
          <Composer />
          <div className="lg:hidden"><TodayCard ayah={ayah} /></div>
          <div className="flex items-center gap-2 px-1 text-xs text-muted-foreground" role="presentation">
            <span className="h-px flex-1 bg-input" />সাম্প্রতিক প্রকাশনা<span className="h-px flex-1 bg-input" />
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

        {/* Right rail */}
        <aside className="hidden space-y-3 lg:block">
          <TodayCard ayah={ayah} />
          {stats && (
            <section aria-labelledby="stats-title" className="surface px-4 py-3">
              <h2 id="stats-title" className="text-base font-semibold">যাদুল মুসলিমে এখন</h2>
              <dl className="mt-2 grid grid-cols-2 gap-y-2 text-sm">
                <dt className="text-muted-foreground">উত্তর দেওয়া প্রশ্ন</dt><dd className="text-right font-semibold tabular-nums">{toBnDigits(stats.questions)}</dd>
                <dt className="text-muted-foreground">প্রবন্ধ</dt><dd className="text-right font-semibold tabular-nums">{toBnDigits(stats.articles)}</dd>
                <dt className="text-muted-foreground">হাদীস</dt><dd className="text-right font-semibold tabular-nums">{toBnDigits(1925)}</dd>
                <dt className="text-muted-foreground">আয়াত (অনুবাদসহ)</dt><dd className="text-right font-semibold tabular-nums">{toBnDigits(6236)}</dd>
              </dl>
              <Link href="/ask" className="mt-3 block rounded-full border border-primary py-1.5 text-center text-sm font-semibold text-primary hover:bg-secondary">প্রশ্ন পাঠান</Link>
            </section>
          )}
          <nav aria-label="সাইটের তথ্য" className="px-4 text-center text-xs leading-6 text-muted-foreground">
            {legalLinks.map((l) => <Link key={l.href} href={l.href} className="mx-1.5 hover:text-primary hover:underline">{l.label}</Link>)}
            <p className="mt-1">© {siteConfig.copyrightYear} {siteConfig.nameBn}</p>
          </nav>
        </aside>
      </div>
    </div>
  );
}
