import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { VoiceSearch } from "@/components/hadith/voice-search";
import { Pagination } from "@/components/admin/pagination";
import { fmtNum, getBook, HADITH_BOOKS, searchBookHadiths } from "@/lib/hadith-books";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "হাদীস খুঁজুন", robots: { index: false } };
const SIZE = 20;

/** Highlight marks come from the database; everything else is escaped. */
function Snippet({ html }: { html: string }) {
  const safe = html.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/&lt;mark&gt;/g, '<mark class="rounded bg-[#fbe7b5] px-0.5 text-inherit">').replace(/&lt;\/mark&gt;/g, "</mark>");
  return <p className="mt-2 text-[15px] leading-[1.8] text-foreground/85" dangerouslySetInnerHTML={{ __html: safe }} />;
}

export default async function HadithSearchPage({ searchParams }: { searchParams: Promise<{ q?: string; book?: string; page?: string }> }) {
  const { q = "", book = "", page: p } = await searchParams;
  const page = Math.max(1, Number(p) || 1);
  const b = book ? getBook(book) : null;
  const { rows, total } = q.trim() ? await searchBookHadiths(q, { book: b?.slug, page, size: SIZE }) : { rows: [], total: 0 };
  const link = (extra: Record<string, string>) => `/hadith/search?${new URLSearchParams({ q, ...(b ? { book: b.slug } : {}), ...extra }).toString()}`;

  return (
    <section className="mx-auto max-w-4xl px-4 py-4 md:py-6">
      <Breadcrumbs items={[{ label: "হাদীস", href: "/hadith" }, { label: "খুঁজুন" }]} />
      <h1 className="mb-4 text-2xl font-bold text-[#0d3550]">হাদীস খুঁজুন</h1>
      <VoiceSearch action="/hadith/search" defaultValue={q} hidden={b ? { book: b.slug } : {}} placeholder="শব্দ বা হাদীস নম্বর লিখুন" />
      <nav aria-label="কিতাব" className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        <Link href={`/hadith/search?${new URLSearchParams({ q }).toString()}`} className={cn("shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold", !b ? "border-primary bg-primary text-white" : "bg-white hover:border-primary")}>সব কিতাব</Link>
        {HADITH_BOOKS.map((x) => (
          <Link key={x.slug} href={`/hadith/search?${new URLSearchParams({ q, book: x.slug }).toString()}`} className={cn("shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold", b?.slug === x.slug ? "border-primary bg-primary text-white" : "bg-white hover:border-primary")}>{x.name_bn}</Link>
        ))}
      </nav>
      {q.trim() && <p className="mt-4 text-sm text-muted-foreground">“{q}” – {fmtNum(total)}টি হাদীস পাওয়া গেছে{b ? `, ${b.name_bn}-এ` : ""}</p>}
      <ul className="mt-3 space-y-3">
        {rows.map((h) => {
          const bk = getBook(h.book)!;
          return (
            <li key={h.id} className="surface px-4 py-4 sm:px-5">
              <Link href={`/hadith/books/${h.book}/${h.num}`} className="font-semibold text-primary hover:underline">{bk.name_bn}: {fmtNum(h.num)}</Link>
              <Snippet html={h.snippet} />
            </li>
          );
        })}
      </ul>
      {q.trim() && rows.length === 0 && <p className="surface mt-3 px-4 py-10 text-center text-sm text-muted-foreground">কিছু পাওয়া যায়নি। অন্য শব্দ বা বানানে চেষ্টা করুন, অথবা হাদীস নম্বর লিখুন।</p>}
      <Pagination page={page} pageCount={Math.ceil(total / SIZE)} total={total} pageSize={SIZE} makeHref={(n) => link({ page: String(n) })} />
    </section>
  );
}
