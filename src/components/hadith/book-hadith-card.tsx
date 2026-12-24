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
  const chip = "inline-flex h-8 items-center gap-1 rounded-full px-3 text-[13px] font-semibold";
  return (
    <article id={`h-${h.num}`} className="surface scroll-mt-24 overflow-hidden">
      <header className="flex flex-wrap items-center gap-2 border-b border-[#edf2f6] bg-[#fafcfd] px-4 py-2.5 sm:px-5">
        {linkTitle ? <Link href={h.href} className={cn(chip, "bg-primary text-white hover:bg-[#094e72]")}>হাদীস নং {h.numLabel}</Link> : <span className={cn(chip, "bg-primary text-white")}>হাদীস নং {h.numLabel}</span>}
        {h.intlLabel && <span className={cn(chip, "bg-[#e7f3fa] text-primary")} title="আরবি সংস্করণ (মুহাম্মাদ ফুয়াদ আব্দুল বাকী) অনুযায়ী নম্বর">আন্তর্জাতিক নং {h.intlLabel}</span>}
        {showBook && <span className="text-[13px] font-semibold text-[#0d3550]">{h.bookName}</span>}
        {h.grades.slice(0, 1).map((g, i) => <span key={i} className={cn("ml-auto rounded-full px-3 py-1 text-xs font-semibold", TONE[g.tone])}>{g.grade}</span>)}
      </header>
      {h.chapterName && <p className="px-4 pt-3 text-[13.5px] font-semibold text-[#b07d22] sm:px-5">অধ্যায়: {h.chapterName}</p>}
      <div className="px-4 py-4 sm:px-5">
        {showArabic && h.text_ar && <ArabicText pid={pid} ar={h.text_ar} className="text-[length:calc(22px*var(--ar-k,1))] leading-[2.05] text-foreground" />}
        {h.text_bn ? <p className={cn("zm-tr text-[16px] leading-[1.9] text-foreground/90", showArabic && h.text_ar && "mt-4 border-t border-dashed pt-4")}>{h.text_bn}</p>
          : <p className="mt-3 text-sm text-muted-foreground">এই হাদীসের বাংলা অনুবাদ এখনো যুক্ত হয়নি।</p>}
        {h.grades.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {h.grades.map((g, i) => (
              <li key={i} className={cn("rounded-full px-3 py-1 text-xs font-semibold", TONE[g.tone])}>
                {g.grade}{g.name ? <span className="font-normal opacity-80"> – {g.name}</span> : null}
              </li>
            ))}
          </ul>
        )}
      </div>
      <footer className="border-t border-[#edf2f6] px-2 py-1.5 sm:px-3">
        <ArabicActions bar pid={pid} ar={showArabic && h.text_ar ? h.text_ar : undefined} bn={h.text_bn || undefined} source={ref}
          text={`${h.text_ar ? h.text_ar + "\n\n" : ""}${h.text_bn}\n\n– ${ref}`} path={linkTitle ? h.href : undefined} title={ref} bookmark={`${h.book}:${h.num}`} />
      </footer>
    </article>
  );
}
