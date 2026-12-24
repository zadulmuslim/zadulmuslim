import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { HadithList, HadithSources } from "@/components/hadith/parts";
import { Pagination } from "@/components/admin/pagination";
import { ancestors, descendants, getHadithCategories, listHadiths } from "@/lib/hadith";
import { toBnDigits } from "@/lib/utils";

export const revalidate = false; // fixed content: kept until the next release

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const id = Number((await params).id);
  const c = (await getHadithCategories()).find((x) => x.id === id);
  return c ? { title: `${c.title_bn} – হাদীস`, alternates: { canonical: `/hadith/category/${id}` } } : {};
}

export default async function HadithCategoryPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ page?: string }> }) {
  const id = Number((await params).id);
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const cats = await getHadithCategories();
  const cat = cats.find((c) => c.id === id);
  if (!cat) notFound();
  const chain = ancestors(cats, id);
  const subs = cats.filter((c) => c.parent_id === id);
  const { rows, count } = await listHadiths({ categoryIds: descendants(cats, id), page });

  return (
    <section className="mx-auto max-w-4xl px-4 py-8 md:py-12">
      <Breadcrumbs items={[{ label: "হোম", href: "/" }, { label: "হাদীস", href: "/hadith" }, { label: "বিষয়ভিত্তিক", href: "/hadith?tab=topics" }, ...chain.slice(0, -1).map((c) => ({ label: c.title_bn, href: `/hadith/category/${c.id}` })), { label: cat.title_bn }]} />
      <h1 className="text-2xl font-bold text-primary md:text-3xl">{cat.title_bn}</h1>
      <p className="mb-5 mt-1 text-sm text-muted-foreground">{toBnDigits(count)}টি হাদীস</p>
      {subs.length > 0 && (
        <section aria-labelledby="chapters" className="mb-8">
          <h2 id="chapters" className="mb-3 text-lg font-bold text-[#0d3550]">অধ্যায়সমূহ <span className="text-sm font-normal text-muted-foreground">({toBnDigits(subs.length)})</span></h2>
          <ol className="grid gap-2 sm:grid-cols-2">
            {subs.map((s, i) => (
              <li key={s.id}>
                <Link href={`/hadith/category/${s.id}`} className="flex h-full items-center gap-3 rounded-xl border border-[#e1ebf2] bg-white p-3 transition-shadow hover:border-primary/30 hover:shadow-[0_2px_6px_rgba(0,0,0,0.1)]">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#e7f3fa] text-sm font-bold text-primary">{toBnDigits(i + 1)}</span>
                  <span className="min-w-0 flex-1 font-semibold leading-snug text-[#0d3550]">{s.title_bn}</span>
                  <span className="shrink-0 rounded-full bg-[#fbf3e2] px-2.5 py-0.5 text-xs font-semibold text-[#7a520f]">{toBnDigits(s.hadeeths_count)}</span>
                </Link>
              </li>
            ))}
          </ol>
          <h2 className="mb-3 mt-8 text-lg font-bold text-[#0d3550]">এই বিষয়ের সব হাদীস</h2>
        </section>
      )}
      {rows.length ? <HadithList rows={rows} /> : <p className="rounded-lg border bg-card px-4 py-10 text-center text-sm text-muted-foreground">এই বিষয়ে এখনো কোনো হাদীস নেই।</p>}
      <Pagination page={page} pageCount={Math.ceil(count / 20)} total={count} pageSize={20} makeHref={(n) => `/hadith/category/${id}?page=${n}`} />
      <HadithSources className="mt-10" />
    </section>
  );
}
