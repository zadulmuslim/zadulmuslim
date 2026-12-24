import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, MessageCircleQuestion, Search } from "lucide-react";
import { MicButton } from "@/components/search/mic-button";
import { getQuestionCategories, listQuestions } from "@/lib/content";
import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { Pagination } from "@/components/admin/pagination";
import { formatBnDate } from "@/lib/format";
import { cn, toBnDigits } from "@/lib/utils";

export const revalidate = 300;

type SP = Promise<{ category?: string; q?: string; page?: string }>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const { category } = await searchParams;
  const cat = (await getQuestionCategories()).find((c) => c.slug === category);
  return {
    title: cat ? `${cat.name_bn} – প্রশ্নোত্তর` : "প্রশ্নোত্তর",
    description: "বিজ্ঞ আলেমগণের কুরআন-সুন্নাহভিত্তিক শরয়ী সমাধান – নামায, বিবাহ, আধুনিক মাসায়েল, আকিদা ও আরও অনেক বিষয়ে।",
    alternates: { canonical: cat ? `/qa?category=${cat.slug}` : "/qa" },
  };
}

export default async function QaIndex({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const categories = await getQuestionCategories();
  const cat = categories.find((c) => c.slug === sp.category);
  const q = (sp.q ?? "").trim().slice(0, 100);
  const page = Math.max(1, Number(sp.page) || 1);
  const { rows, count } = await listQuestions({ categoryId: cat?.id, q: q || undefined, page });

  const href = (p: Record<string, string | undefined>) => {
    const params = new URLSearchParams();
    Object.entries({ category: cat?.slug, q: q || undefined, ...p }).forEach(([k, v]) => v && params.set(k, v));
    const s = params.toString();
    return `/qa${s ? `?${s}` : ""}`;
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-4 md:py-6">
      <Breadcrumbs items={[{ label: "হোম", href: "/" }, { label: "প্রশ্নোত্তর", href: cat ? "/qa" : undefined }, ...(cat ? [{ label: cat.name_bn }] : [])]} />
      <div className="surface -mx-4 mb-4 mt-3 flex flex-col gap-4 px-5 py-4 max-sm:rounded-none max-sm:border-x-0 sm:mx-0 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold md:text-[28px]">{cat ? cat.name_bn : "প্রশ্নোত্তর"}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{toBnDigits(count)}টি প্রশ্নোত্তর{q && ` · "${q}" অনুসন্ধান`}</p>
          <Link href="/ask" className="mt-3 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white lg:hidden"><MessageCircleQuestion className="size-4" /> প্রশ্ন করুন</Link>
        </div>
        <form action="/qa" className="relative w-full md:w-80">
          {cat && <input type="hidden" name="category" value={cat.slug} />}
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input name="q" defaultValue={q} placeholder="প্রশ্নোত্তরে খুঁজুন…" aria-label="প্রশ্নোত্তরে খুঁজুন" className="h-10 w-full rounded-md border-0 bg-[#e8eef3] pl-10 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
          <MicButton submitForm className="absolute right-1 top-1/2 size-8 -translate-y-1/2" />
        </form>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-8">
        <aside aria-label="বিষয়" className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <ul className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0">
            <li className="shrink-0">
              <Link href={href({ category: undefined, page: undefined })} className={cn("block whitespace-nowrap rounded-full border px-4 py-1.5 text-sm lg:rounded-lg lg:border-0 lg:px-3 lg:py-2", !cat ? "border-primary bg-primary font-semibold text-white" : "bg-card hover:border-primary lg:bg-transparent lg:hover:bg-secondary")}>
                সব বিষয়
              </Link>
            </li>
            {categories.map((c) => (
              <li key={c.id} className="shrink-0">
                <Link href={href({ category: c.slug, page: undefined })} className={cn("block whitespace-nowrap rounded-full border px-4 py-1.5 text-sm lg:rounded-lg lg:border-0 lg:px-3 lg:py-2", cat?.id === c.id ? "border-primary bg-primary font-semibold text-white" : "bg-card hover:border-primary lg:bg-transparent lg:hover:bg-secondary")}>
                  {c.name_bn}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/ask" className="mt-4 hidden items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary/90 lg:flex">
            <MessageCircleQuestion className="size-5" /> আপনার প্রশ্ন জিজ্ঞাসা করুন
          </Link>
        </aside>

        <section className="min-w-0">
          {rows.length ? (
            <ul className="surface divide-y overflow-hidden">
              {rows.map((r) => (
                <li key={r.id}>
                  <Link href={`/qa/${r.slug}`} className="group flex items-start gap-3 px-4 py-4 hover:bg-secondary/40 sm:px-5">
                    <ChevronLeft className="mt-1.5 size-4 shrink-0 rotate-180 text-accent" aria-hidden />
                    <span className="min-w-0">
                      <span className="block break-words font-medium leading-relaxed group-hover:text-primary">{r.title}</span>
                      {r.question && <span className="mt-0.5 line-clamp-2 block text-[14px] leading-relaxed text-muted-foreground">{r.question}</span>}
                      <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><span className="rounded-full bg-[#e7f3fa] px-2 py-0.5 font-semibold text-primary">{r.question_categories?.name_bn ?? "সাধারণ"}</span>{formatBnDate(r.published_at)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-lg border bg-card px-6 py-14 text-center">
              <p className="text-muted-foreground">{q ? "আপনার অনুসন্ধানের সাথে মেলে এমন প্রশ্নোত্তর পাওয়া যায়নি।" : "এই বিষয়ে এখনো কোনো প্রশ্নোত্তর প্রকাশিত হয়নি।"}</p>
              <Link href="/ask" className="mt-4 inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary/90">প্রশ্ন করুন</Link>
            </div>
          )}
          <Pagination page={page} pageCount={Math.ceil(count / 20)} total={count} pageSize={20} makeHref={(p) => href({ page: String(p) })} />
        </section>
      </div>
    </div>
  );
}
