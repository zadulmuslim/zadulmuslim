import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { HadithList, HadithSources } from "@/components/hadith/parts";
import { Pagination } from "@/components/admin/pagination";
import { getHadithCategories, listHadiths } from "@/lib/hadith";
import { HADITH_BOOKS } from "@/lib/hadith-books";
import { BookGrid } from "@/components/hadith/book-grid";
import { MicButton } from "@/components/search/mic-button";
import { cn } from "@/lib/utils";
import { toBnDigits } from "@/lib/utils";

export const metadata: Metadata = {
  title: "হাদীসের কিতাবসমূহ – বুখারী, মুসলিমসহ সিহাহ সিত্তা",
  description: "সহীহ বুখারী, সহীহ মুসলিম, আবু দাউদ, তিরমিযী, নাসাঈ, ইবনে মাজাহ, মুয়াত্তা মালিক ও আরবাঈন নববী – আরবি মূল পাঠ ও বাংলা অনুবাদ, অধ্যায়ভিত্তিক; সাথে বিষয়ভিত্তিক হাদীস।",
  alternates: { canonical: "/hadith" },
};

export default async function HadithPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string; tab?: string }> }) {
  const { q = "", page: p, tab } = await searchParams;
  const topics = tab === "topics" || Boolean(q);
  const page = Math.max(1, Number(p) || 1);
  const cats = await getHadithCategories();
  const roots = cats.filter((c) => c.parent_id === null);
  const total = roots.reduce((s, c) => s + c.hadeeths_count, 0);
  const results = q ? await listHadiths({ q, page }) : null;

  return (
    <section className="mx-auto max-w-6xl px-4 py-4 md:py-6">
      <Breadcrumbs items={[{ label: "হোম", href: "/" }, { label: "হাদীস" }]} />
      <div className="cover-band relative -mx-4 overflow-hidden px-4 pb-16 pt-10 text-center text-white sm:mx-0 sm:rounded-3xl sm:pb-20">
        <h1 className="text-[clamp(28px,7vw,44px)] font-bold">হাদীসের কিতাবসমূহ</h1>
        <p className="mx-auto mt-2 max-w-xl text-[15px] text-white/80">সিহাহ সিত্তা, মুয়াত্তা মালিক ও আরবাঈন নববী – আরবি মূল পাঠ ও বাংলা অনুবাদ, অধ্যায় ধরে।</p>
      </div>
      <nav aria-label="হাদীস দেখার ধরন" className="relative z-10 mx-auto -mt-8 flex w-fit gap-1 rounded-full border bg-white p-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.1)]">
        <Link href="/hadith" aria-current={!topics ? "page" : undefined} className={cn("rounded-full px-5 py-2.5 text-[15px] font-bold sm:px-7", !topics ? "bg-primary text-white" : "text-[#0d3550] hover:bg-secondary")}>কিতাবভিত্তিক</Link>
        <Link href="/hadith?tab=topics" aria-current={topics ? "page" : undefined} className={cn("rounded-full px-5 py-2.5 text-[15px] font-bold sm:px-7", topics ? "bg-primary text-white" : "text-[#0d3550] hover:bg-secondary")}>বিষয়ভিত্তিক</Link>
      </nav>

      {!topics && (
        <div className="mt-6">
          <BookGrid books={HADITH_BOOKS} />
        </div>
      )}

      {topics && (
        <form action="/hadith" className="mx-auto mt-6 flex max-w-xl items-center gap-2 rounded-full border bg-white p-1.5 pl-4">
          <input type="hidden" name="tab" value="topics" />
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <label htmlFor="hq" className="sr-only">বিষয়ভিত্তিক হাদীস খুঁজুন</label>
          <input id="hq" name="q" defaultValue={q} placeholder="বিষয়ভিত্তিক হাদীসে খুঁজুন… যেমন: নিয়ত" className="h-10 min-w-0 flex-1 bg-transparent text-sm text-foreground focus:outline-none" />
          <MicButton submitForm />
          <button className="h-10 rounded-full bg-primary px-5 text-sm font-semibold text-white">খুঁজুন</button>
        </form>
      )}

      {topics && <div className="mt-6">
      {results ? (
        <div>
          <p className="mb-3 text-sm text-muted-foreground">“{q}” – {toBnDigits(results.count)}টি হাদীস পাওয়া গেছে · <Link href="/hadith?tab=topics" className="text-primary underline">সব বিষয়</Link></p>
          {results.rows.length ? <HadithList rows={results.rows} /> : <p className="rounded-lg border bg-card px-4 py-10 text-center text-sm text-muted-foreground">কোনো হাদীস পাওয়া যায়নি। অন্য শব্দ দিয়ে চেষ্টা করুন।</p>}
          <Pagination page={page} pageCount={Math.ceil(results.count / 20)} total={results.count} pageSize={20} makeHref={(n) => `/hadith?tab=topics&q=${encodeURIComponent(q)}&page=${n}`} />
        </div>
      ) : (
        <>
          <h2 className="mb-4 text-xl font-bold text-primary">বিষয়ভিত্তিক হাদীস <span className="text-sm font-normal text-muted-foreground">({toBnDigits(total)}+)</span></h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {roots.map((c, i) => {
              const chapters = cats.filter((s) => s.parent_id === c.id).length;
              return (
                <li key={c.id}>
                  <Link href={`/hadith/category/${c.id}`} className="flex h-full items-center gap-4 rounded-2xl border border-[#e1ebf2] bg-white p-4 transition-shadow hover:border-primary/30 hover:shadow-[0_2px_6px_rgba(0,0,0,0.1)]">
                    <span className="grid size-12 shrink-0 rotate-45 place-items-center rounded-xl bg-[#fbf3e2]"><span className="-rotate-45 text-lg font-bold text-[#7a520f]">{toBnDigits(i + 1)}</span></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[17px] font-bold leading-snug text-[#0d3550]">{c.title_bn}</span>
                      <span className="mt-0.5 block text-[13px] text-muted-foreground">সংকলন: হাদীস বিশ্বকোষ (HadeethEnc)</span>
                      <span className="mt-1.5 flex flex-wrap gap-1.5 text-xs font-semibold">
                        {chapters > 0 && <span className="rounded-full bg-[#e7f3fa] px-2.5 py-0.5 text-primary">{toBnDigits(chapters)} অধ্যায়</span>}
                        <span className="rounded-full bg-[#fbf3e2] px-2.5 py-0.5 text-[#7a520f]">{toBnDigits(c.hadeeths_count)} হাদীস</span>
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
            <li>
              <Link href="/dua" className="flex h-full items-center gap-4 rounded-2xl border border-[#e1ebf2] bg-white p-4 transition-shadow hover:border-primary/30 hover:shadow-[0_2px_6px_rgba(0,0,0,0.1)]">
                <span className="grid size-12 shrink-0 rotate-45 place-items-center rounded-xl bg-[#e9f6ef]"><span className="-rotate-45 text-lg" aria-hidden>🤲</span></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[17px] font-bold leading-snug text-[#0d3550]">দু'আ ও যিকির</span>
                  <span className="mt-0.5 block text-[13px] text-muted-foreground">সহীহ হাদীসে বর্ণিত দৈনন্দিন দু'আ</span>
                  <span className="mt-1.5 flex flex-wrap gap-1.5 text-xs font-semibold"><span className="rounded-full bg-[#e7f3fa] px-2.5 py-0.5 text-primary">বিষয়ভিত্তিক</span></span>
                </span>
              </Link>
            </li>
          </ul>
        </>
      )}
      </div>}
      <p className="mt-10 rounded-lg border border-dashed bg-card p-4 text-xs leading-relaxed text-muted-foreground">
        <strong className="text-foreground">উৎস:</strong> কিতাবভিত্তিক হাদীসের আরবি পাঠ ও বাংলা অনুবাদ উন্মুক্ত হাদীস সংগ্রহ (fawazahmed0/hadith-api) থেকে নেওয়া; বাংলা অনুবাদগুলো বাংলাদেশে প্রকাশিত প্রচলিত অনুবাদ। হাদীসের মান উল্লিখিত মুহাদ্দিসগণের।
      </p>
      {topics && <HadithSources className="mt-4" />}
    </section>
  );
}
