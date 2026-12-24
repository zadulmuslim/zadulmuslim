"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Heart, Search, Share2 } from "lucide-react";
import { BookmarkLoginPrompt, useBookmarks } from "@/components/account/use-bookmarks";
import { MicButton } from "@/components/search/mic-button";
import { ISLAMIC_NAMES, type IslamicName } from "@/data/islamic-names";
import { cn, toBnDigits } from "@/lib/utils";

type Tab = "boy" | "girl" | "fav";
const key = (n: IslamicName) => `${n.gender}:${n.bn}`;
const firstLetter = (s: string) => s.trim().charAt(0);

export function NameFinder({ initialTab = "boy", initialQ = "" }: { initialTab?: Tab; initialQ?: string }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [q, setQ] = useState(initialQ);
  const [letter, setLetter] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const { refs, toggle, needLogin, closeLogin, signedIn } = useBookmarks("name");

  const pool = tab === "fav" ? ISLAMIC_NAMES.filter((n) => refs.includes(key(n))) : ISLAMIC_NAMES.filter((n) => n.gender === tab);
  const letters = useMemo(() => [...new Set(pool.map((n) => firstLetter(n.bn)))].sort((a, b) => a.localeCompare(b, "bn")), [pool]);
  const shown = useMemo(() => {
    const t = q.trim();
    return pool
      .filter((n) => (!letter || firstLetter(n.bn) === letter) && (!t || n.bn.includes(t) || n.ar.includes(t) || n.meaning.includes(t)))
      .sort((a, b) => a.bn.localeCompare(b.bn, "bn"));
  }, [pool, q, letter]);

  async function copy(n: IslamicName) {
    try { await navigator.clipboard.writeText(`${n.bn} (${n.ar})\nঅর্থ: ${n.meaning}`); setCopied(key(n)); setTimeout(() => setCopied(null), 1600); } catch {}
  }
  async function share(n: IslamicName) {
    const text = `${n.bn} (${n.ar}) – অর্থ: ${n.meaning}`;
    if (navigator.share) { try { await navigator.share({ title: n.bn, text, url: location.href }); } catch {} } else copy(n);
  }

  const TABS: { v: Tab; label: string; count: number }[] = [
    { v: "boy", label: "ছেলেদের নাম", count: ISLAMIC_NAMES.filter((n) => n.gender === "boy").length },
    { v: "girl", label: "মেয়েদের নাম", count: ISLAMIC_NAMES.filter((n) => n.gender === "girl").length },
    { v: "fav", label: "প্রিয় তালিকা", count: refs.length },
  ];

  return (
    <div>
      <BookmarkLoginPrompt open={needLogin} onClose={closeLogin} title="প্রিয় তালিকায় রাখতে লগইন করুন" body="পছন্দের নামগুলো আপনার অ্যাকাউন্টে জমা থাকবে; পরিবারের সাথে আলোচনা করে পরে যেকোনো ডিভাইস থেকে দেখতে পারবেন।" />
      <div role="tablist" aria-label="নামের ধরন" className="mx-auto flex w-fit gap-1 rounded-full border bg-white p-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.1)]">
        {TABS.map((t) => (
          <button key={t.v} type="button" role="tab" aria-selected={tab === t.v} onClick={() => { setTab(t.v); setLetter(null); }}
            className={cn("rounded-full px-3.5 py-2 text-[14px] font-bold sm:px-5 sm:text-[15px]", tab === t.v ? "bg-primary text-white" : "text-[#0d3550] hover:bg-secondary")}>
            {t.label} <span className="font-normal opacity-80">({toBnDigits(t.count)})</span>
          </button>
        ))}
      </div>

      <label className="mx-auto mt-4 flex h-12 max-w-xl items-center gap-2 rounded-full border bg-white px-4 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10">
        <Search className="size-4 text-primary" aria-hidden />
        <span className="sr-only">নাম বা অর্থ খুঁজুন</span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="নাম বা অর্থ লিখুন, যেমন: আলো" className="h-full min-w-0 flex-1 bg-transparent text-[15px] focus:outline-none" />
        <MicButton onText={setQ} />
      </label>

      {letters.length > 1 && (
        <div className="no-scrollbar -mx-4 mt-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0" aria-label="প্রথম অক্ষর">
          <button type="button" onClick={() => setLetter(null)} aria-pressed={!letter} className={cn("h-9 shrink-0 rounded-lg border px-3 text-[14px] font-semibold", !letter ? "border-primary bg-primary text-white" : "bg-white text-[#0d3550]")}>সব</button>
          {letters.map((l) => (
            <button key={l} type="button" onClick={() => setLetter(letter === l ? null : l)} aria-pressed={letter === l} className={cn("size-9 shrink-0 rounded-lg border text-[15px] font-semibold", letter === l ? "border-primary bg-primary text-white" : "bg-white text-[#0d3550] hover:border-primary")}>{l}</button>
          ))}
        </div>
      )}

      <p className="mt-4 text-sm text-muted-foreground">{toBnDigits(shown.length)}টি নাম</p>
      {shown.length === 0 ? (
        <p className="mt-2 rounded-2xl border border-dashed bg-white px-4 py-10 text-center text-[15px] text-muted-foreground">
          {tab === "fav" ? (signedIn ? "এখনো কোনো নাম প্রিয় তালিকায় রাখেননি। নামের পাশের ♡ চাপুন।" : "প্রিয় তালিকা দেখতে লগইন করুন, তারপর নামের পাশের ♡ চাপুন।") : "এই খোঁজে কোনো নাম পাওয়া যায়নি।"}
        </p>
      ) : (
        <ul className="mt-2 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((n) => {
            const fav = refs.includes(key(n));
            return (
              <li key={key(n)} className="surface flex items-start gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[19px] font-bold text-[#0d3550]">{n.bn}</p>
                    <p lang="ar" dir="rtl" className="font-arabic text-[length:calc(22px*var(--ar-k,1))] leading-tight text-[#b07d22]">{n.ar}</p>
                  </div>
                  <p className="mt-1 text-[15px] leading-relaxed text-foreground/85"><span className="font-semibold text-primary">অর্থ: </span>{n.meaning}</p>
                  <div className="-mb-1.5 -ml-2 mt-1.5 flex">
                    <button type="button" onClick={() => toggle(key(n))} aria-pressed={fav} aria-label={fav ? "প্রিয় তালিকা থেকে সরান" : "প্রিয় তালিকায় রাখুন"} title={fav ? "প্রিয় তালিকা থেকে সরান" : "প্রিয় তালিকায় রাখুন"} className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted"><Heart className={cn("size-4", fav && "fill-[#d9534f] text-[#d9534f]")} /></button>
                    <button type="button" onClick={() => copy(n)} aria-label="কপি করুন" title="কপি করুন" className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted">{copied === key(n) ? <Check className="size-4 text-[#2f9e6b]" /> : <Copy className="size-4" />}</button>
                    <button type="button" onClick={() => share(n)} aria-label="শেয়ার করুন" title="শেয়ার করুন" className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted"><Share2 className="size-4" /></button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
