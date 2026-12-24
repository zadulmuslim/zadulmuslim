import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { BookHadithCard } from "@/components/hadith/book-hadith-card";
import { Pagination } from "@/components/admin/pagination";
import { ChapterControls } from "@/components/hadith/chapter-controls";
import { VoiceSearch } from "@/components/hadith/voice-search";
import { HADITH_BOOKS, chapterHadiths, fmtNum, getBook, getChapters, toCard } from "@/lib/hadith-books";

export const revalidate = 86400;
const SIZES = [10, 20, 50];

async function load(params: Promise<{ book: string; num: string }>) {
  const { book, num } = await params;
  const b = getBook(book);
  if (!b) return null;
  const chapters = await getChapters(b.slug);
  const i = chapters.findIndex((c) => c.num === Number(num));
  if (i < 0) return null;
  return { b, chapters, i, c: chapters[i]! };
}

export async function generateMetadata({ params }: { params: Promise<{ book: string; num: string }> }): Promise<Metadata> {
  const d = await load(params);
  if (!d) return {};
  return { title: `${d.c.name_bn} – ${d.b.name_bn}`, description: `${d.b.name_bn}, অধ্যায় ${fmtNum(d.c.num)}: ${d.c.name_bn} – ${fmtNum(d.c.count)}টি হাদীস, আরবি ও বাংলা অনুবাদ।`, alternates: { canonical: `/hadith/books/${d.b.slug}/chapter/${d.c.num}` } };
}

export default async function ChapterPage({ params, searchParams }: { params: Promise<{ book: string; num: string }>; searchParams: Promise<{ page?: string; size?: string }> }) {
  const d = await load(params);
  if (!d) notFound();
  const { b, chapters, i, c } = d;
  const sp = await searchParams;
  const SIZE = SIZES.includes(Number(sp.size)) ? Number(sp.size) : 20;
  const page = Math.max(1, Number(sp.page) || 1);
  const { rows, total } = await chapterHadiths(b.slug, c.num, page, SIZE);
  const prev = chapters[i - 1], next = chapters[i + 1];

  return (
    <section className="mx-auto max-w-4xl px-4 py-4 md:py-6">
      <Breadcrumbs items={[{ label: "হাদীস", href: "/hadith" }, { label: b.name_bn, href: `/hadith/books/${b.slug}` }, { label: `অধ্যায় ${fmtNum(c.num)}` }]} />
      <header className="surface overflow-hidden">
        <div className="cover-band px-5 pb-5 pt-5 text-white sm:px-7">
          <div className="flex items-start justify-between gap-4">
            <Link href={`/hadith/books/${b.slug}`} className="min-w-0 hover:underline">
              <span className="block text-[13px] text-white/75">{b.title_bn}</span>
              <span className="block text-[clamp(20px,4.6vw,26px)] font-bold leading-tight">{b.name_bn}</span>
            </Link>
            <p lang="ar" dir="rtl" className="shrink-0 pt-1 font-arabic text-[clamp(20px,4.6vw,26px)] text-[#f3cf8c]">{b.name_ar}</p>
          </div>
          <h1 className="mt-4 text-[clamp(19px,4.4vw,24px)] font-bold leading-snug"><span className="text-[#f3cf8c]">অধ্যায় {fmtNum(c.num)}:</span> {c.name_bn}</h1>
          <p className="mt-3 flex flex-wrap gap-2 text-[13px] font-semibold">
            <span className="rounded-full bg-white/15 px-3 py-1">{fmtNum(total)}টি হাদীস</span>
            {c.first != null && c.last ? <span className="rounded-full bg-white/15 px-3 py-1">হাদীস {fmtNum(c.first)} – {fmtNum(c.last)}</span> : null}
            <span className="rounded-full bg-white/15 px-3 py-1">মোট {fmtNum(b.hadith_count)} হাদীস · {fmtNum(chapters.length)} অধ্যায়</span>
          </p>
        </div>
        <div className="space-y-3 px-4 py-4 sm:px-6">
          <VoiceSearch action="/hadith/search" hidden={{ book: b.slug }} placeholder={`${b.name_bn}-এ খুঁজুন: শব্দ বা হাদীস নম্বর`} />
          <ChapterControls book={b.slug} books={HADITH_BOOKS.map((x) => ({ slug: x.slug, name: x.name_bn }))} chapters={chapters.map((x) => ({ num: x.num, name: x.name_bn }))} current={c.num} />
        </div>
      </header>
      <p className="mt-3 rounded-xl bg-[#fdf8ec] px-4 py-2.5 text-[13px] leading-relaxed text-[#7a520f]">নুসখা ও প্রকাশনীভেদে হাদীসের নম্বর কিছুটা আলাদা হতে পারে। যেখানে আরবি (আন্তর্জাতিক) নম্বর আলাদা, সেখানে সেটিও দেওয়া আছে।</p>

      <div className="mt-4 space-y-3">
        {rows.map((h) => <BookHadithCard key={h.id} h={toCard(h, b)} />)}
      </div>
      <Pagination page={page} pageCount={Math.ceil(total / SIZE)} total={total} pageSize={SIZE} sizeOptions={SIZES} makeHref={(n) => `/hadith/books/${b.slug}/chapter/${c.num}?page=${n}${SIZE !== 20 ? `&size=${SIZE}` : ""}`} />

      <nav aria-label="অধ্যায়" className="mt-8 grid grid-cols-2 gap-3">
        {prev ? (
          <Link href={`/hadith/books/${b.slug}/chapter/${prev.num}`} className="surface flex items-center gap-2 p-3.5 hover:border-primary/40">
            <ChevronLeft className="size-5 shrink-0 text-primary" aria-hidden />
            <span className="min-w-0"><span className="block text-xs text-muted-foreground">আগের অধ্যায়</span><span className="block truncate text-sm font-semibold">{prev.name_bn}</span></span>
          </Link>
        ) : <span />}
        {next && (
          <Link href={`/hadith/books/${b.slug}/chapter/${next.num}`} className="surface flex items-center justify-end gap-2 p-3.5 text-right hover:border-primary/40">
            <span className="min-w-0"><span className="block text-xs text-muted-foreground">পরের অধ্যায়</span><span className="block truncate text-sm font-semibold">{next.name_bn}</span></span>
            <ChevronRight className="size-5 shrink-0 text-primary" aria-hidden />
          </Link>
        )}
      </nav>
    </section>
  );
}
