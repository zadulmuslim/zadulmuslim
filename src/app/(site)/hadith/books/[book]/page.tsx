import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { VoiceSearch } from "@/components/hadith/voice-search";
import { fmtNum, getBook, getChapters } from "@/lib/hadith-books";

export const revalidate = false; // fixed content: kept until the next release
/** Each page is built on its first visit, then served from the cache. */
export async function generateStaticParams() { return []; }

export async function generateMetadata({ params }: { params: Promise<{ book: string }> }): Promise<Metadata> {
  const b = getBook((await params).book);
  if (!b) return {};
  return { title: `${b.name_bn} – অধ্যায়সমূহ`, description: `${b.name_bn} (${b.title_bn}) – ${b.author_bn}। ${b.about_bn}`, alternates: { canonical: `/hadith/books/${b.slug}` } };
}

export default async function BookPage({ params }: { params: Promise<{ book: string }> }) {
  const b = getBook((await params).book);
  if (!b) notFound();
  const chapters = await getChapters(b.slug);

  return (
    <section className="mx-auto max-w-4xl px-4 py-4 md:py-6">
      <Breadcrumbs items={[{ label: "হোম", href: "/" }, { label: "হাদীস", href: "/hadith" }, { label: b.name_bn }]} />
      <header className="surface overflow-hidden">
        <div className="cover-band px-5 pb-6 pt-6 text-white sm:px-7">
          <p className="text-sm text-white/75">{b.title_bn}</p>
          <h1 className="mt-1 text-[clamp(26px,6vw,38px)] font-bold leading-tight">{b.name_bn}</h1>
          <p lang="ar" dir="rtl" className="mt-1 text-right font-arabic text-2xl text-[#f3cf8c]">{b.name_ar}</p>
        </div>
        <div className="space-y-3 px-5 py-5 sm:px-7">
          <p className="text-[15px] font-semibold text-[#0d3550]">{b.author_bn}</p>
          <p className="text-[15px] leading-relaxed text-foreground/85">{b.about_bn}</p>
          <p className="flex flex-wrap gap-2 text-sm font-semibold">
            <span className="rounded-full bg-[#e7f3fa] px-3 py-1 text-primary">{fmtNum(chapters.length || b.chapter_count)} অধ্যায়</span>
            <span className="rounded-full bg-[#fbf3e2] px-3 py-1 text-[#7a520f]">{fmtNum(b.hadith_count)} হাদীস</span>
          </p>
        </div>
      </header>

      <VoiceSearch action="/hadith/search" hidden={{ book: b.slug }} placeholder={`${b.name_bn}-এ খুঁজুন: শব্দ বা হাদীস নম্বর`} className="mt-5" />

      <h2 className="mb-3 mt-7 text-xl font-bold text-[#0d3550]">অধ্যায়সমূহ</h2>
      {chapters.length === 0 ? (
        <p className="surface px-4 py-10 text-center text-sm text-muted-foreground">এই কিতাবের হাদীস যুক্ত হচ্ছে। কিছুক্ষণ পর আবার দেখুন।</p>
      ) : (
        <ol className="grid gap-2.5">
          {chapters.map((c) => (
            <li key={c.num}>
              <Link href={`/hadith/books/${b.slug}/chapter/${c.num}`} className="flex items-center gap-4 rounded-2xl border border-[#e1ebf2] bg-white p-3.5 transition-shadow hover:border-primary/30 hover:shadow-[0_2px_6px_rgba(0,0,0,0.1)]">
                <span className="grid size-11 shrink-0 rotate-45 place-items-center rounded-xl bg-[#e7f3fa]"><span className="-rotate-45 text-[15px] font-bold text-primary">{fmtNum(c.num)}</span></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-semibold leading-snug text-[#0d3550]">{c.name_bn}</span>
                  {c.first != null && c.last != null && c.last > 0 && <span className="text-xs text-muted-foreground">হাদীস {fmtNum(c.first)} – {fmtNum(c.last)}</span>}
                </span>
                <span className="shrink-0 rounded-full bg-[#fbf3e2] px-2.5 py-0.5 text-xs font-semibold text-[#7a520f]">{fmtNum(c.count)}টি</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
