"use client";
import Link from "next/link";
import { ArabicActions } from "@/components/reading/arabic-actions";
import { ArabicText } from "@/components/reading/arabic-text";
import { cn } from "@/lib/utils";

export interface CardHadith { book: string; bookName: string; num: number; numLabel: string; intlLabel?: string; chapterName?: string; text_bn: string; text_ar: string; grades: { name: string; grade: string; tone: "sahih" | "hasan" | "daif" | "other" }[]; href: string }

const TONE = { sahih: "bg-[#e6f4ec] text-[#1f6b45]", hasan: "bg-[#fbf3e2] text-[#7a520f]", daif: "bg-[#fdf0ef] text-[#a1352b]", other: "bg-secondary text-muted-foreground" } as const;

/** One hadith from a book: number chips, Arabic, Bengali, grades and the full action bar. */
export function BookHadithCard({ h, showArabic = true, linkTitle = true, showBook = false }: { h: CardHadith; showArabic?: boolean; linkTitle?: boolean; showBook?: boolean }) {
  const ref = `${h.bookName}, হাদীস নং ${h.numLabel}`;
  const pid = `b-${h.book}-${h.num}`;
  return (
    <article id={`h-${h.num}`} className="surface scroll-mt-24 p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {linkTitle ? <Link href={h.href} title="হাদীসটি আলাদা পাতায়" className="rounded-full bg-[#e7f3fa] px-2.5 py-0.5 text-xs font-bold text-primary hover:bg-primary hover:text-white">হাদীস {h.numLabel}</Link>
            : <span className="rounded-full bg-[#e7f3fa] px-2.5 py-0.5 text-xs font-bold text-primary">হাদীস {h.numLabel}</span>}
          {h.intlLabel && <span className="rounded-full bg-[#f2f4f5] px-2.5 py-0.5 text-xs font-semibold text-muted-foreground" title="আরবি সংস্করণ (মুহাম্মাদ ফুয়াদ আব্দুল বাকী) অনুযায়ী নম্বর">আন্তর্জাতিক {h.intlLabel}</span>}
          {showBook && <span className="text-xs font-semibold text-[#0d3550]">{h.bookName}</span>}
        </div>
        <ArabicActions pid={pid} ar={showArabic && h.text_ar ? h.text_ar : undefined} bn={h.text_bn || undefined} source={ref}
          text={`${h.text_ar ? h.text_ar + "\n\n" : ""}${h.text_bn}\n\n– ${ref}`} path={linkTitle ? h.href : undefined} title={ref} bookmark={`${h.book}:${h.num}`} className="-mr-1.5 shrink-0" />
      </div>
      {h.chapterName && <p className="mb-2 text-[13.5px] font-semibold text-[#b07d22]">অধ্যায়: {h.chapterName}</p>}
      {showArabic && h.text_ar && <ArabicText pid={pid} ar={h.text_ar} className="text-[length:calc(22px*var(--ar-k,1))] leading-[2.1] text-foreground" />}
      {h.text_bn ? <p className={cn("zm-tr text-[16px] leading-[1.9] text-foreground/90", showArabic && h.text_ar && "mt-4 border-t border-dashed pt-4")}>{h.text_bn}</p>
        : <p className="mt-3 text-sm text-muted-foreground">এই হাদীসের বাংলা অনুবাদ এখনো যুক্ত হয়নি।</p>}
      {h.grades.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-1.5">
          {h.grades.map((g, i) => (
            <li key={i} className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", TONE[g.tone])}>
              {g.grade}{g.name ? <span className="font-normal opacity-80"> – {g.name}</span> : null}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
