import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { bookSubjects, listBooks } from "@/lib/library";
import { cn, toBnDigits } from "@/lib/utils";
import { HADITH_BOOKS } from "@/lib/hadith-books";

export const metadata: Metadata = {
  title: "লাইব্রেরি – ইসলামী বই",
  description: "বিষয়ভিত্তিক ইসলামী বই – অনলাইনে পড়ুন ও ডাউনলোড করুন।",
  alternates: { canonical: "/library" },
};

export default async function LibraryPage({ searchParams }: { searchParams: Promise<{ subject?: string }> }) {
  const subject = (await searchParams).subject?.slice(0, 80);
  const [books, subjects] = await Promise.all([listBooks(subject), bookSubjects()]);
  return (
    <section className="mx-auto max-w-6xl px-4 py-4 md:py-6">
      <Breadcrumbs items={[{ label: "হোম", href: "/" }, { label: "লাইব্রেরি" }]} />
      <h1 className="text-[clamp(24px,5vw,32px)] font-bold text-[#0d3550]">লাইব্রেরি</h1>
      <p className="mb-5 mt-1 text-[15px] text-muted-foreground">কুরআন, হাদীসের কিতাব ও বিষয়ভিত্তিক ইসলামী বই: অনলাইনে পড়ুন।</p>
      <section aria-labelledby="read-online" className="mb-8">
        <h2 id="read-online" className="mb-3 text-xl font-bold text-[#0d3550]">অনলাইনে পড়ুন</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[{ href: "/quran", title: "আল কুরআন", ar: "القرآن الكريم", meta: "১১৪ সূরা · তাফসীরসহ" }, ...HADITH_BOOKS.map((b) => ({ href: `/hadith/books/${b.slug}`, title: b.name_bn, ar: b.name_ar, meta: `${toBnDigits(b.hadith_count)} হাদীস` }))].map((b) => (
            <li key={b.href}>
              <Link href={b.href} className="group block">
                <div className="relative flex aspect-[3/4] flex-col items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#0d3550] to-[#0b5f8a] p-3 text-center text-white transition-transform group-hover:-translate-y-0.5">
                  <span className="absolute inset-y-0 left-2 w-px bg-[#e6b740]/40" aria-hidden />
                  <span className="absolute inset-x-3 top-3 h-px bg-[#e6b740]/50" aria-hidden />
                  <span className="absolute inset-x-3 bottom-3 h-px bg-[#e6b740]/50" aria-hidden />
                  <span lang="ar" dir="rtl" className="font-arabic text-[20px] leading-snug text-[#f3cf8c]">{b.ar}</span>
                  <span className="mt-2 text-[14px] font-bold leading-tight">{b.title}</span>
                </div>
                <p className="mt-2 text-[14px] font-semibold leading-snug text-[#0d3550] group-hover:text-primary">{b.title}</p>
                <p className="text-[12.5px] text-muted-foreground">{b.meta}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <h2 className="mb-3 text-xl font-bold text-[#0d3550]">বই সংগ্রহ</h2>
      {subjects.length > 0 && (
        <nav className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4" aria-label="বিষয়">
          {["", ...subjects].map((s) => (
            <Link key={s || "all"} href={s ? `/library?subject=${encodeURIComponent(s)}` : "/library"} className={cn("whitespace-nowrap rounded-full border px-4 py-1.5 text-sm", (subject ?? "") === s ? "border-primary bg-primary font-semibold text-white" : "bg-card hover:border-primary")}>{s || "সব বই"}</Link>
          ))}
        </nav>
      )}
      {books.length ? (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {books.map((b) => (
            <li key={b.id}>
              <Link href={`/library/${b.slug}`} className="group block">
                <div className="aspect-[3/4] overflow-hidden rounded-lg border bg-gradient-to-br from-brand-deep to-primary transition group-hover:border-primary/40">
                  {b.cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={b.cover} alt="" loading="lazy" className="size-full object-cover" />
                  ) : (
                    <span className="grid size-full place-items-center p-3 text-center text-sm font-semibold text-white"><BookOpen className="mb-2 size-8 text-accent" />{b.title}</span>
                  )}
                </div>
                <p className="mt-2 line-clamp-2 text-sm font-semibold leading-snug group-hover:text-primary">{b.title}</p>
                {b.author_name && <p className="text-xs text-muted-foreground">{b.author_name}</p>}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="surface px-4 py-10 text-center text-[15px] text-muted-foreground">অনুমতিপ্রাপ্ত বই যোগ করার কাজ চলছে, ইনশাআল্লাহ শীঘ্রই প্রকাশিত হবে। ততক্ষণ ওপরের কিতাবগুলো অনলাইনে পড়ুন।</p>
      )}
    </section>
  );
}
