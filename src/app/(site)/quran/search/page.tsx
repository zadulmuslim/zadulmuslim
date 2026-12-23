import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { QuranSearch } from "@/components/quran/quran-search";
import { Pagination } from "@/components/admin/pagination";
import { getSurahs, parseQuranRef, searchArabic, searchBengali } from "@/lib/quran";
import { toBnDigits } from "@/lib/utils";

export const metadata: Metadata = { title: "কুরআনে খুঁজুন", robots: { index: false } };
const SIZE = 20;

export default async function QuranSearchPage({ searchParams }: { searchParams: Promise<{ q?: string; lang?: string; page?: string }> }) {
  const { q = "", lang = "bn", page: p } = await searchParams;
  const page = Math.max(1, Number(p) || 1);
  const surahs = await getSurahs();
  const ref = q.trim() ? parseQuranRef(q, surahs) : null;
  if (ref) redirect(`/quran/${ref.surah}${ref.ayah ? `#a-${ref.ayah}` : ""}`);
  const isArabic = lang === "ar" || /[\u0600-\u06FF]/.test(q);
  const { rows, count } = !q.trim() ? { rows: [], count: 0 } : isArabic ? await searchArabic(q, page, SIZE) : await searchBengali(q, page, SIZE);
  const name = (n: number) => surahs.find((s) => s.number === n)?.name_bn ?? "";

  return (
    <section className="mx-auto max-w-4xl px-4 py-4 md:py-6">
      <Breadcrumbs items={[{ label: "আল কুরআন", href: "/quran" }, { label: "খুঁজুন" }]} />
      <h1 className="mb-4 text-2xl font-bold text-[#0d3550]">কুরআনে খুঁজুন</h1>
      <QuranSearch defaultValue={q} defaultLang={isArabic ? "ar" : lang} />
      {q.trim() && <p className="mt-4 text-sm text-muted-foreground">“{q}” – {toBnDigits(count)}টি আয়াত পাওয়া গেছে{lang === "en" ? "। ইংরেজিতে সূরার নাম বা “Baqarah 255” লিখে সরাসরি যাওয়া যায়; শব্দ খোঁজা হয়েছে বাংলা অর্থে।" : ""}</p>}
      <ul className="mt-3 space-y-3">
        {rows.map((x) => (
          <li key={`${x.surah}:${x.ayah}`} className="surface px-4 py-4 sm:px-5">
            <Link href={`/quran/${x.surah}#a-${x.ayah}`} className="font-semibold text-primary hover:underline">সূরা {name(x.surah)} {toBnDigits(x.surah)}:{toBnDigits(x.ayah)}</Link>
            <p lang="ar" dir="rtl" className="mt-2 font-quran text-[22px] leading-[2.1]">{x.text_ar}</p>
            {x.text_bn && <p className="mt-2 text-[15.5px] leading-[1.8] text-foreground/90">{x.text_bn}</p>}
          </li>
        ))}
      </ul>
      {q.trim() && rows.length === 0 && <p className="surface mt-3 px-4 py-10 text-center text-sm text-muted-foreground">কিছু পাওয়া যায়নি। অন্য শব্দে চেষ্টা করুন, অথবা “২:২৫৫” লিখে সরাসরি আয়াতে যান।</p>}
      <Pagination page={page} pageCount={Math.ceil(count / SIZE)} makeHref={(n) => `/quran/search?${new URLSearchParams({ q, lang, page: String(n) }).toString()}`} />
    </section>
  );
}
