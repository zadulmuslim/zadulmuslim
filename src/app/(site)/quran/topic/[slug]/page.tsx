import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { QURAN_TOPICS, topicBySlug } from "@/data/quran-topics";
import { getAyahsByRefs, getSurahs } from "@/lib/quran";
import { toBnDigits } from "@/lib/utils";

export const revalidate = false; // fixed content: kept until the next release
/** Each page is built on its first visit, then served from the cache. */
export async function generateStaticParams() { return []; }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const t = topicBySlug((await params).slug);
  return t ? { title: `${t.name} – কুরআনের আয়াত`, description: `${t.about}: কুরআনের নির্বাচিত আয়াত, আরবি ও বাংলা অর্থসহ।`, alternates: { canonical: `/quran/topic/${t.slug}` } } : {};
}

export default async function TopicPage({ params }: { params: Promise<{ slug: string }> }) {
  const t = topicBySlug((await params).slug);
  if (!t) notFound();
  const [groups, surahs] = await Promise.all([getAyahsByRefs(t.refs), getSurahs()]);
  const name = (n: number) => surahs.find((s) => s.number === n)?.name_bn ?? "";
  const i = QURAN_TOPICS.findIndex((x) => x.slug === t.slug);
  const next = QURAN_TOPICS[i + 1];

  return (
    <section className="mx-auto max-w-4xl px-4 py-4 md:py-6">
      <Breadcrumbs items={[{ label: "আল কুরআন", href: "/quran" }, { label: "বিষয়ভিত্তিক", href: "/quran?tab=topics" }, { label: t.name }]} />
      <header className="surface px-5 py-5 sm:px-6">
        <p className="text-sm font-semibold text-primary">বিষয়ভিত্তিক আয়াত</p>
        <h1 className="mt-1 text-[clamp(24px,5vw,32px)] font-bold text-[#0d3550]">{t.name}</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">{t.about}</p>
      </header>
      <ol className="mt-4 space-y-3">
        {groups.map((g, gi) => {
          const [s, a, b] = t.refs[gi]!;
          return (
            <li key={gi} className="surface overflow-hidden">
              <div className="flex items-center justify-between gap-2 border-b border-[#edf2f6] px-4 py-3 sm:px-5">
                <Link href={`/quran/${s}#a-${a}`} className="font-semibold text-primary hover:underline">সূরা {name(s)} {toBnDigits(s)}:{toBnDigits(a)}{b ? `–${toBnDigits(b)}` : ""}</Link>
              </div>
              <div className="space-y-4 px-4 py-4 sm:px-5">
                {g.map((x) => (
                  <div key={x.ayah}>
                    <p lang="ar" dir="rtl" className="font-quran text-[24px] leading-[2.2]">{x.text_ar} <span className="text-[0.75em] text-accent">﴿{x.ayah.toLocaleString("ar-EG")}﴾</span></p>
                    {x.text_bn && <p className="mt-2 text-[16px] leading-[1.85] text-foreground/90"><span className="font-semibold text-primary">({toBnDigits(x.ayah)})</span> {x.text_bn}</p>}
                  </div>
                ))}
              </div>
            </li>
          );
        })}
      </ol>
      {next && (
        <Link href={`/quran/topic/${next.slug}`} className="surface mt-6 block px-5 py-4 text-right hover:border-primary/40">
          <span className="block text-xs text-muted-foreground">পরের বিষয়</span><span className="font-semibold text-[#0d3550]">{next.name} →</span>
        </Link>
      )}
    </section>
  );
}
