"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Settings2 } from "lucide-react";
import { getPrefs, onPrefs, setPrefs } from "@/components/reading/prefs";
import { openReadingSettings } from "@/components/reading/reading-prefs";
import { cn, toBnDigits } from "@/lib/utils";

/** Book and chapter pickers, "আরবী দেখুন" switch and settings for the hadith reader. */
export function ChapterControls({ book, books, chapters, current }: { book: string; books: { slug: string; name: string }[]; chapters: { num: number; name: string }[]; current: number }) {
  const router = useRouter();
  const [ar, setAr] = useState(true);
  useEffect(() => { setAr(getPrefs().ar); return onPrefs((p) => setAr(p.ar)); }, []);
  const sel = "h-11 w-full min-w-0 rounded-xl border bg-white px-3 text-[15px] text-[#0d3550] focus:border-primary focus:outline-none";
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_auto]">
      <label className="min-w-0">
        <span className="mb-1 block text-[13px] font-semibold text-muted-foreground">কিতাব</span>
        <select value={book} onChange={(e) => router.push(`/hadith/books/${e.target.value}`)} className={sel}>
          {books.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}
        </select>
      </label>
      <label className="min-w-0">
        <span className="mb-1 block text-[13px] font-semibold text-muted-foreground">অধ্যায়</span>
        <select value={current} onChange={(e) => router.push(`/hadith/books/${book}/chapter/${e.target.value}`)} className={sel}>
          {chapters.map((c) => <option key={c.num} value={c.num}>{toBnDigits(c.num)}. {c.name}</option>)}
        </select>
      </label>
      <div className="col-span-2 flex items-end gap-2 sm:col-span-1">
        <button type="button" role="switch" aria-checked={ar} onClick={() => setPrefs({ ar: !ar })} className={cn("inline-flex h-11 items-center gap-2 rounded-xl border px-3.5 text-[14.5px] font-semibold", ar ? "border-primary bg-[#e7f3fa] text-primary" : "bg-white text-[#0d3550]")}>
          <span className={cn("relative h-5 w-9 rounded-full transition-colors", ar ? "bg-primary" : "bg-[#cfd8de]")}><span className={cn("absolute top-0.5 size-4 rounded-full bg-white transition-[left]", ar ? "left-[18px]" : "left-0.5")} /></span>
          আরবী দেখুন
        </button>
        <button type="button" onClick={openReadingSettings} aria-label="পড়া ও শোনার সেটিং" title="পড়া ও শোনার সেটিং" className="grid size-11 place-items-center rounded-xl border bg-white text-[#0d3550] hover:border-primary"><Settings2 className="size-5" /></button>
      </div>
    </div>
  );
}
