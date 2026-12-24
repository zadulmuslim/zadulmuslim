"use client";
import Link from "next/link";
import { ArabicActions } from "@/components/reading/arabic-actions";
import { ArabicText } from "@/components/reading/arabic-text";
import { cn } from "@/lib/utils";

export interface CardHadith { book: string; bookName: string; num: number; numLabel: string; chapterName?: string; text_bn: string; text_ar: string; grades: { name: string; grade: string; tone: "sahih" | "hasan" | "daif" | "other" }[]; href: string }

/** One hadith from a book: number, Arabic, Bengali, grades, copy and share. */
export function BookHadithCard({ h, showArabic = true, linkTitle = true }: { h: CardHadith; showArabic?: boolean; linkTitle?: boolean }) {
  const ref = `${h.bookName}, হাদীস নং ${h.numLabel}`;
  return (
    <article className="surface overflow-hidden">
      <header className="flex items-center gap-3 border-b border-[#edf2f6] px-4 py-3 sm:px-5">
        <span className="grid size-10 shrink-0 rotate-45 place-items-center rounded-lg bg-[#e7f3fa]"><span className="-rotate-45 text-[13px] font-bold text-primary">{h.numLabel}</span></span>
        <div className="min-w-0 flex-1">
          {linkTitle ? <Link href={h.href} className="block truncate text-[15px] font-semibold text-[#0d3550] hover:text-primary hover:underline">{h.bookName}: {h.numLabel}</Link>
            : <p className="truncate text-[15px] font-semibold text-[#0d3550]">{h.bookName}: {h.numLabel}</p>}
          {h.chapterName && <p className="truncate text-xs text-muted-foreground">অধ্যায়: {h.chapterName}</p>}
        </div>
        <ArabicActions pid={`b-${h.book}-${h.num}`} ar={showArabic && h.text_ar ? h.text_ar : undefined} bn={h.text_bn || undefined} text={`${h.text_ar ? h.text_ar + "\n\n" : ""}${h.text_bn}\n\n– ${ref}`} path={h.href} title={ref} bookmark={`${h.book}:${h.num}`} className="-mr-2" />
      </header>
      <div className="px-4 py-4 sm:px-5">
        {showArabic && h.text_ar && <ArabicText pid={`b-${h.book}-${h.num}`} ar={h.text_ar} className="text-[length:calc(22px*var(--ar-k,1))] leading-[2.05] text-foreground" />}
        {h.text_bn ? <p className={cn("text-[16px] leading-[1.9] text-foreground/90", showArabic && h.text_ar && "zm-tr mt-4 border-t border-dashed pt-4")}>{h.text_bn}</p>
          : <p className="mt-3 text-sm text-muted-foreground">এই হাদীসের বাংলা অনুবাদ এখনো যুক্ত হয়নি।</p>}
        {h.grades.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {h.grades.map((g, i) => (
              <li key={i} className={cn("rounded-full px-3 py-1 text-xs font-semibold",
                g.tone === "sahih" ? "bg-[#e6f4ec] text-[#1f6b45]" : g.tone === "hasan" ? "bg-[#fbf3e2] text-[#7a520f]" : g.tone === "daif" ? "bg-[#fdf0ef] text-[#a1352b]" : "bg-secondary text-muted-foreground")}>
                {g.grade}{g.name ? <span className="font-normal opacity-80"> – {g.name}</span> : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}
