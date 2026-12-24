import type { Metadata } from "next";
import Link from "next/link";
import { BookmarkCheck, BookOpen, GraduationCap, Heart, ScrollText } from "lucide-react";
import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { RemoveBookmark } from "@/components/account/remove-bookmark";
import { requireUser } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { getSurahs } from "@/lib/quran";
import { HADITH_BOOKS } from "@/lib/hadith-books";
import { ISLAMIC_NAMES } from "@/data/islamic-names";
import { SALAT_GUIDE } from "@/data/salat-guide";
import { SUNNAH_GUIDE } from "@/data/sunnah-guide";
import { HAJJ_GUIDE } from "@/data/hajj-guide";
import { toBnDigits } from "@/lib/utils";

export const metadata: Metadata = { title: "আমার সংগ্রহ", robots: { index: false } };

const GUIDES = [SALAT_GUIDE, SUNNAH_GUIDE, HAJJ_GUIDE];

export default async function MyCollectionPage() {
  const user = await requireUser("/account/bookmarks");
  const db = await getDb();
  const [{ results }, surahs] = await Promise.all([
    db.d1.prepare("SELECT kind, ref FROM user_bookmarks WHERE user_id = ? ORDER BY created_at DESC").bind(user.id).all<{ kind: string; ref: string }>(),
    getSurahs(),
  ]);
  const rows = results ?? [];
  const of = (k: string) => rows.filter((r) => r.kind === k).map((r) => r.ref);

  const quran = of("quran").map((ref) => {
    const [s, a] = ref.split(":").map(Number) as [number, number];
    return { ref, href: `/quran/${s}#a-${a}`, label: `সূরা ${surahs.find((x) => x.number === s)?.name_bn ?? ""} ${toBnDigits(s)}:${toBnDigits(a)}` };
  });
  const hadith = of("hadith").map((ref) => {
    const [b, n] = ref.split(":") as [string, string];
    if (b === "enc") return { ref, href: `/hadith/${n}`, label: `বিষয়ভিত্তিক হাদীস ${toBnDigits(n)}` };
    return { ref, href: `/hadith/books/${b}/${n}`, label: `${HADITH_BOOKS.find((x) => x.slug === b)?.name_bn ?? b}, হাদীস ${toBnDigits(n)}` };
  });
  const names = of("name").map((ref) => {
    const [g, bn] = ref.split(":") as [string, string];
    const n = ISLAMIC_NAMES.find((x) => x.gender === g && x.bn === bn);
    return { ref, href: `/names?tab=fav`, label: bn, sub: n ? `${n.ar} – ${n.meaning}` : "" };
  });
  const guideDone = of("guide");

  const Section = ({ id, title, icon: Icon, empty, emptyHref, emptyCta, children, count }: { id: string; title: string; icon: typeof BookOpen; empty: string; emptyHref: string; emptyCta: string; children: React.ReactNode; count: number }) => (
    <section id={id} aria-labelledby={`${id}-h`} className="surface scroll-mt-24 p-5">
      <h2 id={`${id}-h`} className="mb-3 flex items-center gap-2 text-lg font-bold text-[#0d3550]"><Icon className="size-5 text-primary" aria-hidden />{title} <span className="text-sm font-normal text-muted-foreground">({toBnDigits(count)})</span></h2>
      {count === 0 ? <p className="text-[15px] text-muted-foreground">{empty} <Link href={emptyHref} className="font-semibold text-primary underline">{emptyCta}</Link></p> : children}
    </section>
  );
  const List = ({ kind, items }: { kind: string; items: { ref: string; href: string; label: string; sub?: string }[] }) => (
    <ul className="divide-y">
      {items.map((i) => (
        <li key={i.ref} className="flex items-center gap-2 py-2">
          <Link href={i.href} className="min-w-0 flex-1 hover:text-primary">
            <span className="block text-[15px] font-semibold">{i.label}</span>
            {i.sub && <span className="block truncate text-[13px] text-muted-foreground">{i.sub}</span>}
          </Link>
          <RemoveBookmark kind={kind} refKey={i.ref} label={i.label} />
        </li>
      ))}
    </ul>
  );

  return (
    <section className="mx-auto max-w-4xl px-4 py-4 md:py-6">
      <Breadcrumbs items={[{ label: "হোম", href: "/" }, { label: "আমার অ্যাকাউন্ট", href: "/account" }, { label: "আমার সংগ্রহ" }]} />
      <h1 className="text-[clamp(24px,5vw,32px)] font-bold text-[#0d3550]">আমার সংগ্রহ</h1>
      <p className="mb-5 mt-1 text-[15px] text-muted-foreground">বুকমার্ক করা আয়াত ও হাদীস, প্রিয় নাম আর শিক্ষার অগ্রগতি – সব ডিভাইস থেকে এক জায়গায়।</p>
      <nav aria-label="এই পাতায়" className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4">
        {[["quran", "আয়াত"], ["hadith", "হাদীস"], ["names", "প্রিয় নাম"], ["progress", "শিক্ষার অগ্রগতি"]].map(([id, l]) => (
          <a key={id} href={`#${id}`} className="whitespace-nowrap rounded-full border bg-card px-4 py-1.5 text-sm font-semibold text-[#0d3550] hover:border-primary">{l}</a>
        ))}
      </nav>
      <div className="space-y-4">
        <Section id="quran" title="বুকমার্ক করা আয়াত" icon={BookOpen} count={quran.length} empty="এখনো কোনো আয়াত বুকমার্ক করেননি।" emptyHref="/quran" emptyCta="কুরআন পড়ুন"><List kind="quran" items={quran} /></Section>
        <Section id="hadith" title="বুকমার্ক করা হাদীস" icon={ScrollText} count={hadith.length} empty="এখনো কোনো হাদীস বুকমার্ক করেননি।" emptyHref="/hadith" emptyCta="হাদীস পড়ুন"><List kind="hadith" items={hadith} /></Section>
        <Section id="names" title="প্রিয় নাম" icon={Heart} count={names.length} empty="প্রিয় তালিকায় কোনো নাম নেই।" emptyHref="/names" emptyCta="নাম দেখুন"><List kind="name" items={names} /></Section>
        <section id="progress" aria-labelledby="progress-h" className="surface scroll-mt-24 p-5">
          <h2 id="progress-h" className="mb-3 flex items-center gap-2 text-lg font-bold text-[#0d3550]"><GraduationCap className="size-5 text-primary" aria-hidden />শিক্ষার অগ্রগতি</h2>
          <ul className="space-y-4">
            {GUIDES.map((g) => {
              const id = g.storageKey.replace(/^zm-|-progress$/g, "");
              const done = g.chapters.filter((c) => guideDone.includes(`${id}:${c.slug}`));
              const next = g.chapters.find((c) => !guideDone.includes(`${id}:${c.slug}`));
              return (
                <li key={g.base}>
                  <div className="flex items-baseline justify-between gap-2">
                    <Link href={g.base} className="font-semibold text-[#0d3550] hover:text-primary">{g.title}</Link>
                    <span className="text-[13px] text-muted-foreground">{toBnDigits(done.length)}/{toBnDigits(g.chapters.length)} অধ্যায়</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#e3e9ed]"><div className="h-full rounded-full bg-primary" style={{ width: `${(done.length / g.chapters.length) * 100}%` }} /></div>
                  {next && <Link href={`${g.base}/${next.slug}`} className="mt-1.5 inline-block text-[14px] font-semibold text-primary hover:underline">পরের অধ্যায়: {next.title} ›</Link>}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
      <p className="mt-6 flex items-center gap-1.5 text-[13px] text-muted-foreground"><BookmarkCheck className="size-4" aria-hidden />যেকোনো আয়াত, হাদীস বা নামের পাশের বুকমার্ক/♡ বোতামে চাপ দিলে এখানে যোগ হয়।</p>
    </section>
  );
}
