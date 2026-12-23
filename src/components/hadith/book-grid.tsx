"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Info, X } from "lucide-react";
import { VoiceSearch } from "./voice-search";
import { toBnDigits } from "@/lib/utils";

type Book = { slug: string; name_bn: string; name_ar: string; title_bn: string; author_bn: string; about_bn: string; hadith_count: number; chapter_count: number };
const norm = (s: string) => s.toLowerCase().replace(/[\s\-–.]/g, "");
const ALIASES: Record<string, string> = { bukhari: "bukhari বুখারি", muslim: "muslim", abudawud: "abu dawud দাউদ দাঊদ", tirmidhi: "tirmidhi তিরমিজি", nasai: "nasai নাসায়ী নাসায়ি", ibnmajah: "ibn majah মাজা", malik: "malik muwatta মুয়াত্তা মুওয়াত্তা", nawawi: "nawawi 40 চল্লিশ আরবাইন" };

/** Hadith index: search box (filters books as you type, Enter searches every hadith) and the book cards. */
export function BookGrid({ books }: { books: Book[] }) {
  const [q, setQ] = useState("");
  const [info, setInfo] = useState<Book | null>(null);
  const shown = useMemo(() => {
    const t = norm(q);
    return t ? books.filter((b) => norm(`${b.name_bn} ${b.title_bn} ${b.name_ar} ${b.author_bn} ${ALIASES[b.slug] ?? ""}`).includes(t)) : books;
  }, [q, books]);

  return (
    <>
      <VoiceSearch action="/hadith/search" placeholder="কিতাবের নাম বা হাদীসের শব্দ লিখুন (বুখারী / নিয়ত)" onType={setQ} className="mx-auto max-w-2xl" />
      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {shown.map((b, i) => (
          <li key={b.slug} className="relative">
            <Link href={`/hadith/books/${b.slug}`} className="flex h-full items-center gap-4 rounded-2xl border border-[#e1ebf2] bg-white p-4 pr-14 transition-shadow hover:border-primary/30 hover:shadow-[0_2px_6px_rgba(0,0,0,0.1)]">
              <span className="grid size-12 shrink-0 rotate-45 place-items-center rounded-xl bg-[#e7f3fa]"><span className="-rotate-45 text-lg font-bold text-primary">{toBnDigits(books.indexOf(b) + 1)}</span></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[17px] font-bold leading-snug text-[#0d3550]">{b.title_bn} – {b.name_bn}</span>
                <span lang="ar" dir="rtl" className="mt-0.5 block text-right font-arabic text-[19px] leading-snug text-foreground/80">{b.name_ar}</span>
                <span className="mt-1.5 flex flex-wrap gap-1.5 text-xs font-semibold">
                  <span className="rounded-full bg-[#e7f3fa] px-2.5 py-0.5 text-primary">{toBnDigits(b.chapter_count)} অধ্যায়</span>
                  <span className="rounded-full bg-[#fbf3e2] px-2.5 py-0.5 text-[#7a520f]">{toBnDigits(b.hadith_count)} হাদীস</span>
                </span>
              </span>
            </Link>
            <button type="button" onClick={() => setInfo(b)} aria-label={`${b.name_bn} সম্পর্কে`} className="absolute right-3 top-3 grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-primary"><Info className="size-5" /></button>
          </li>
        ))}
        {shown.length === 0 && (
          <li className="col-span-full rounded-2xl border border-dashed bg-white px-4 py-8 text-center text-sm text-muted-foreground">
            এই নামে কোনো কিতাব নেই। Enter চাপলে সব হাদীসের ভেতরে “{q}” খোঁজা হবে।
          </li>
        )}
      </ul>
      {info && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[#0b2233]/55 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && setInfo(null)}>
          <div role="dialog" aria-modal="true" aria-labelledby="book-info" className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.12)] sm:rounded-3xl">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <h2 id="book-info" className="text-xl font-bold text-[#0d3550]">{info.name_bn}</h2>
                <p lang="ar" dir="rtl" className="mt-1 text-right font-arabic text-xl">{info.name_ar}</p>
              </div>
              <button type="button" onClick={() => setInfo(null)} aria-label="বন্ধ করুন" className="grid size-9 place-items-center rounded-full hover:bg-muted"><X className="size-5" /></button>
            </div>
            <dl className="mt-4 space-y-3 text-[15px]">
              <div><dt className="text-xs text-muted-foreground">সংকলক</dt><dd className="font-semibold">{info.author_bn}</dd></div>
              <div><dt className="text-xs text-muted-foreground">পরিচিতি</dt><dd className="leading-relaxed">{info.about_bn}</dd></div>
              <div className="flex gap-6"><div><dt className="text-xs text-muted-foreground">অধ্যায়</dt><dd className="font-semibold">{toBnDigits(info.chapter_count)}</dd></div><div><dt className="text-xs text-muted-foreground">হাদীস</dt><dd className="font-semibold">{toBnDigits(info.hadith_count)}</dd></div></div>
            </dl>
            <Link href={`/hadith/books/${info.slug}`} className="mt-5 block rounded-xl bg-primary py-3 text-center font-semibold text-white">অধ্যায়গুলো দেখুন</Link>
          </div>
        </div>
      )}
    </>
  );
}
