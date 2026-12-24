import type { Metadata } from "next";
import { DuaShell } from "@/components/hadith/dua-view";
import { HadithList } from "@/components/hadith/parts";
import { Pagination } from "@/components/admin/pagination";
import { descendants, DUA_SECTIONS, getHadithCategories, listHadiths } from "@/lib/hadith";
import { toBnDigits } from "@/lib/utils";

export const metadata: Metadata = { title: "দোয়া খুঁজুন", robots: { index: false } };

export default async function DuaSearchPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const { q = "", page: p } = await searchParams;
  const page = Math.max(1, Number(p) || 1);
  const cats = await getHadithCategories();
  const ids = [...new Set(DUA_SECTIONS.flatMap((s) => descendants(cats, s.id)))];
  const res = q.trim() ? await listHadiths({ categoryIds: ids, q, page }) : { rows: [], count: 0 };
  return (
    <DuaShell q={q}>
      <p className="mb-3 text-sm text-muted-foreground">{q.trim() ? `“${q}” – ${toBnDigits(res.count)}টি দোয়া পাওয়া গেছে` : "কী বিষয়ে দোয়া খুঁজছেন লিখুন।"}</p>
      {res.rows.length > 0 ? <HadithList rows={res.rows} /> : q.trim() ? <p className="surface px-4 py-10 text-center text-[15px] text-muted-foreground">কোনো দোয়া পাওয়া যায়নি। অন্য শব্দ দিয়ে চেষ্টা করুন, যেমন: ঘুম, খাওয়া, সফর।</p> : null}
      <Pagination page={page} pageCount={Math.ceil(res.count / 20)} makeHref={(n) => `/dua/search?q=${encodeURIComponent(q)}&page=${n}`} />
    </DuaShell>
  );
}
