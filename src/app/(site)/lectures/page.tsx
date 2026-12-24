import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { LectureCard } from "@/components/content/lecture-card";
import { KIND_LABEL, listLectures, type LectureKind } from "@/lib/library";
import { cn } from "@/lib/utils";
import { getSurahs } from "@/lib/quran";
import { QuranPlayer } from "@/components/quran/quran-player";

export const metadata: Metadata = {
  title: "অডিও-ভিডিও",
  description: "ছয়জন বিখ্যাত কারীর কণ্ঠে পূর্ণ কুরআন তিলাওয়াত এবং নির্ভরযোগ্য আলেমদের বয়ান, দরস, হামদ ও নাত।",
  alternates: { canonical: "/lectures" },
};

export default async function LecturesPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const k = (await searchParams).kind;
  const kind = (["video", "audio", "nasheed"] as const).find((x) => x === k) as LectureKind | undefined;
  const [rows, surahs] = await Promise.all([listLectures(kind), getSurahs()]);
  return (
    <section className="mx-auto max-w-6xl px-4 py-4 md:py-6">
      <Breadcrumbs items={[{ label: "হোম", href: "/" }, { label: "অডিও-ভিডিও" }]} />
      <h1 className="text-[clamp(24px,5vw,32px)] font-bold text-[#0d3550]">অডিও-ভিডিও</h1>
      <p className="mb-5 mt-1 text-[15px] text-muted-foreground">বিখ্যাত কারীদের কুরআন তিলাওয়াত এবং নির্ভরযোগ্য আলেমদের বয়ান, দরস, হামদ ও নাত।</p>
      <section aria-labelledby="tilawat" className="mb-8">
        <h2 id="tilawat" className="mb-3 text-xl font-bold text-[#0d3550]">কুরআন তিলাওয়াত শুনুন</h2>
        <QuranPlayer surahs={surahs.map((x) => ({ number: x.number, name_bn: x.name_bn, name_ar: x.name_ar, ayah_count: x.ayah_count }))} />
      </section>
      <h2 className="mb-3 text-xl font-bold text-[#0d3550]">বয়ান, দরস ও নাত</h2>
      <nav className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4" aria-label="ধরন">
        {[["", "সব"] as const, ...(Object.entries(KIND_LABEL) as [LectureKind, string][])].map(([v, l]) => (
          <Link key={v} href={v ? `/lectures?kind=${v}` : "/lectures"} className={cn("whitespace-nowrap rounded-full border px-4 py-1.5 text-sm", (kind ?? "") === v ? "border-primary bg-primary font-semibold text-white" : "bg-card hover:border-primary")}>{l}</Link>
        ))}
      </nav>
      {rows.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{rows.map((l) => <LectureCard key={l.id} l={l} />)}</div>
      ) : (
        <p className="surface px-4 py-10 text-center text-[15px] text-muted-foreground">নির্বাচিত বয়ান ও দরস যাচাই করে যোগ করা হচ্ছে, ইনশাআল্লাহ শীঘ্রই প্রকাশিত হবে। ততক্ষণ ওপরের প্লেয়ারে কুরআন তিলাওয়াত শুনুন।</p>
      )}
    </section>
  );
}
