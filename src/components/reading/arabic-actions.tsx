"use client";

import { useEffect, useRef, useState } from "react";
import { Bookmark, BookmarkCheck, Check, Copy, Languages, Mic, MoreHorizontal, Pause, Settings2, Share2, Volume2 } from "lucide-react";
import { BookmarkLoginPrompt, useBookmarks } from "@/components/account/use-bookmarks";
import { openReadingSettings } from "@/components/reading/reading-prefs";
import { emit, playAyahs, speak, stopAll } from "@/components/reading/arabic-tools";
import { cn } from "@/lib/utils";

const btn = "grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground";

function BookmarkButton({ refKey }: { refKey: string }) {
  const { refs, toggle, needLogin, closeLogin } = useBookmarks("hadith");
  const on = refs.includes(refKey);
  return (
    <>
      <button type="button" onClick={() => toggle(refKey)} aria-pressed={on} aria-label={on ? "বুকমার্ক সরান" : "বুকমার্ক করুন"} title={on ? "বুকমার্ক সরান" : "বুকমার্ক করুন"} className={btn}>
        {on ? <BookmarkCheck className="size-4 text-primary" /> : <Bookmark className="size-4" />}
      </button>
      <BookmarkLoginPrompt open={needLogin} onClose={closeLogin} />
    </>
  );
}

/**
 * The Quran-reader tools for any Arabic passage: listen (a reciter for Quran
 * passages, the device's Arabic voice otherwise), memorisation check,
 * bookmark, and a menu with listen-to-translation, copy, share and settings.
 * `pid` links it to the passage's <ArabicText>.
 */
export function ArabicActions({ pid, ar, bn, quran, text, path, title, bookmark, className }: {
  pid?: string; ar?: string; bn?: string; quran?: [number, number, number?];
  text: string; path?: string; title?: string; bookmark?: string; className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [playing, setPlaying] = useState<null | "ar" | "bn">(null);
  const [more, setMore] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!more) return;
    const off = (e: MouseEvent) => !menu.current?.contains(e.target as Node) && setMore(false);
    document.addEventListener("mousedown", off);
    return () => document.removeEventListener("mousedown", off);
  }, [more]);
  useEffect(() => () => { if (playing) stopAll(); }, [playing]);

  const url = () => (path ? `${location.origin}${path}` : location.href.split("#")[0]!);
  const note = (m: string) => pid && emit({ pid, type: "msg", text: m });
  const done = () => { setPlaying(null); if (pid) emit({ pid, type: "playing", on: false }); };
  function listen(lang: "ar" | "bn") {
    if (playing) { stopAll(); const was = playing; done(); if (was === lang) return; }
    setPlaying(lang);
    if (pid && lang === "ar") emit({ pid, type: "playing", on: true });
    if (lang === "ar" && quran) playAyahs(quran, done, note);
    else speak(lang === "ar" ? ar! : bn!, lang, done, note);
  }
  async function copy() {
    try { await navigator.clipboard.writeText(`${text}\n${url()}`); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {}
  }
  async function share() {
    if (navigator.share) { try { await navigator.share({ title: title ?? document.title, text: text.slice(0, 220), url: url() }); } catch {} } else copy();
  }

  return (
    <div className={cn("relative flex items-center", className)}>
      {ar && (
        <button type="button" onClick={() => listen("ar")} aria-pressed={playing === "ar"} aria-label={playing === "ar" ? "থামান" : quran ? "তিলাওয়াত শুনুন" : "আরবি শুনুন"} title={playing === "ar" ? "থামান" : quran ? "তিলাওয়াত শুনুন" : "আরবি শুনুন"} className={cn(btn, playing === "ar" && "bg-[#e7f3fa] text-primary")}>
          {playing === "ar" ? <Pause className="size-4" /> : <Volume2 className="size-4" />}
        </button>
      )}
      {ar && pid && (
        <button type="button" onClick={() => emit({ pid, type: "test" })} aria-label="মুখস্থ যাচাই" title="মুখস্থ যাচাই" className={btn}><Mic className="size-4" /></button>
      )}
      {bookmark && <BookmarkButton refKey={bookmark} />}
      <div ref={menu} className="relative">
        <button type="button" onClick={() => setMore((v) => !v)} aria-haspopup="menu" aria-expanded={more} aria-label="আরও" title="আরও" className={btn}>{copied ? <Check className="size-4 text-[#2f9e6b]" /> : <MoreHorizontal className="size-4" />}</button>
        {more && (
          <div role="menu" className="absolute right-0 top-full z-30 mt-1 w-52 overflow-hidden rounded-xl border bg-card p-1 text-[14px] shadow-[0_2px_12px_rgba(0,0,0,0.12)]">
            {bn && <button role="menuitem" type="button" onClick={() => { setMore(false); listen("bn"); }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left hover:bg-muted"><Languages className="size-4 text-primary" />{playing === "bn" ? "অনুবাদ থামান" : "অনুবাদ শুনুন"}</button>}
            <button role="menuitem" type="button" onClick={() => { setMore(false); copy(); }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left hover:bg-muted"><Copy className="size-4 text-primary" />কপি করুন</button>
            <button role="menuitem" type="button" onClick={() => { setMore(false); share(); }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left hover:bg-muted"><Share2 className="size-4 text-primary" />শেয়ার করুন</button>
            <button role="menuitem" type="button" onClick={() => { setMore(false); openReadingSettings(); }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left hover:bg-muted"><Settings2 className="size-4 text-primary" />পড়ার সেটিং</button>
          </div>
        )}
      </div>
    </div>
  );
}
