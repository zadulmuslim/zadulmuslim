"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Search, Settings2, X } from "lucide-react";
import { getPrefs, onPrefs, setPrefs } from "@/components/reading/prefs";
import { openReadingSettings } from "@/components/reading/reading-prefs";
import { cn, toBnDigits } from "@/lib/utils";

/** Quran-reader style controls: book and chapter pickers, then a toolbar with search, Arabic on/off and settings. */
export function ChapterControls({ book, books, chapters, current, search }: { book: string; books: { slug: string; name: string }[]; chapters: { num: number; name: string }[]; current: number; search: React.ReactNode }) {
  const router = useRouter();
  const [ar, setAr] = useState(true);
  const [find, setFind] = useState(false);
  useEffect(() => { setAr(getPrefs().ar); return onPrefs((p) => setAr(p.ar)); }, []);
  const sel = "h-10 w-full min-w-0 rounded-full border bg-card px-4 text-sm text-[#0d3550] focus:border-primary focus:outline-none";
  const tab = "inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-semibold transition-colors";
  return (
    <div className="mt-4 space-y-3">
      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-2">
        <select aria-label="কিতাব" value={book} onChange={(e) => router.push(`/hadith/books/${e.target.value}`)} className={sel}>
          {books.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}
        </select>
        <select aria-label="অধ্যায়" value={current} onChange={(e) => router.push(`/hadith/books/${book}/chapter/${e.target.value}`)} className={sel}>
          {chapters.map((c) => <option key={c.num} value={c.num}>{toBnDigits(c.num)}. {c.name}</option>)}
        </select>
      </div>
      <div className="surface flex items-center gap-1 p-1.5">
        <button type="button" role="switch" aria-checked={ar} onClick={() => setPrefs({ ar: !ar })} className={cn(tab, ar ? "bg-primary text-white" : "text-[#0d3550] hover:bg-muted")}>
          {ar ? <Eye className="size-4" /> : <EyeOff className="size-4" />}আরবী দেখুন
        </button>
        <button type="button" onClick={() => setFind((v) => !v)} aria-expanded={find} className={cn(tab, find ? "bg-[#e7f3fa] text-primary" : "text-[#0d3550] hover:bg-muted")}>
          {find ? <X className="size-4" /> : <Search className="size-4" />}খুঁজুন
        </button>
        <button type="button" onClick={openReadingSettings} aria-label="পড়া ও শোনার সেটিং" title="পড়া ও শোনার সেটিং" className="ml-auto grid size-10 place-items-center rounded-full border text-[#0d3550] hover:border-primary"><Settings2 className="size-[18px]" /></button>
      </div>
      {find && <div>{search}</div>}
    </div>
  );
}
