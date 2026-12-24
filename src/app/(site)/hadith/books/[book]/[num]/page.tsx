import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { BookHadithCard } from "@/components/hadith/book-hadith-card";
import { fmtNum, getBook, getBookHadith, getChapters, toCard } from "@/lib/hadith-books";

export const revalidate = false; // fixed content: kept until the next release
/** Each page is built on its first visit, then served from the cache. */
export async function generateStaticParams() { return []; }

async function load(params: Promise<{ book: string; num: string }>) {
  const { book, num } = await params;
  const b = getBook(book);
  const n = Number(num);
  if (!b || !Number.isFinite(n)) return null;
  const [r, chapters] = await Promise.all([getBookHadith(b.slug, n), getChapters(b.slug)]);
  if (!r) return null;
  return { b, ...r, chapter: chapters.find((c) => c.num === r.hadith.chapter) ?? null };
}

export async function generateMetadata({ params }: { params: Promise<{ book: string; num: string }> }): Promise<Metadata> {
  const d = await load(params);
  if (!d) return {};
  const text = d.hadith.text_bn || d.hadith.text_ar;
  return { title: `${d.b.name_bn} ${fmtNum(d.hadith.num)}`, description: text.slice(0, 160), alternates: { canonical: `/hadith/books/${d.b.slug}/${d.hadith.num}` } };
}

export default async function BookHadithPage({ params }: { params: Promise<{ book: string; num: string }> }) {
  const d = await load(params);
  if (!d) notFound();
  const { b, hadith, prev, next, chapter } = d;
  return (
    <section className="mx-auto max-w-3xl px-4 py-4 md:py-6">
      <Breadcrumbs items={[{ label: "হাদীস", href: "/hadith" }, { label: b.name_bn, href: `/hadith/books/${b.slug}` }, ...(chapter ? [{ label: chapter.name_bn, href: `/hadith/books/${b.slug}/chapter/${chapter.num}` }] : []), { label: `হাদীস ${fmtNum(hadith.num)}` }]} />
      <h1 className="sr-only">{b.name_bn}, হাদীস নং {fmtNum(hadith.num)}</h1>
      <BookHadithCard h={toCard(hadith, b, chapter?.name_bn)} linkTitle={false} />
      <nav aria-label="হাদীস" className="mt-5 grid grid-cols-2 gap-3">
        {prev != null ? (
          <Link href={`/hadith/books/${b.slug}/${prev}`} className="surface flex items-center gap-2 p-3.5 text-sm font-semibold hover:border-primary/40"><ChevronLeft className="size-5 text-primary" aria-hidden />আগের হাদীস ({fmtNum(prev)})</Link>
        ) : <span />}
        {next != null && (
          <Link href={`/hadith/books/${b.slug}/${next}`} className="surface flex items-center justify-end gap-2 p-3.5 text-sm font-semibold hover:border-primary/40">পরের হাদীস ({fmtNum(next)})<ChevronRight className="size-5 text-primary" aria-hidden /></Link>
        )}
      </nav>
    </section>
  );
}
