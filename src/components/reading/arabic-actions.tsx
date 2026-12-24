"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bookmark, BookmarkCheck, Camera, Check, Copy, ExternalLink, Languages, Loader2, Mic, MoreHorizontal, Settings2, Share2, Pause, Play } from "lucide-react";
import { BookmarkLoginPrompt, useBookmarks } from "@/components/account/use-bookmarks";
import { openReadingSettings } from "@/components/reading/reading-prefs";
import { emit, playAyahs, speak, stopAll } from "@/components/reading/arabic-tools";
import { shareAsImage } from "@/components/reading/share-image";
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
 * passages, a male device voice otherwise, as set in the reading settings),
 * memorisation check, bookmark, listen to the translation, copy, link, share
 * as an image, and settings. `pid` links it to the passage's <ArabicText>.
 * `bar` shows every action
 * in one row instead of a menu.
 */
export function ArabicActions({ pid, ar, bn, quran, text, path, title, bookmark, source, bar = false, className }: {
  pid?: string; ar?: string; bn?: string; quran?: [number, number, number?];
  text: string; path?: string; title?: string; bookmark?: string; source?: string; bar?: boolean; className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [playing, setPlaying] = useState<null | "ar" | "bn">(null);
  const [loading, setLoading] = useState(false);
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
  const done = () => { setPlaying(null); setLoading(false); if (pid) emit({ pid, type: "playing", on: false }); };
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
  const image = () => shareAsImage({ ar, bn, source: source ?? title ?? "যাদুল মুসলিম", title: source ? undefined : title });
  const playIcon = (l: "ar" | "bn", Icon: typeof Play) => playing === l ? (loading ? <Loader2 className="size-4 animate-spin" /> : <Pause className="size-4" />) : <Icon className="size-4" />;
  const arLabel = playing === "ar" ? "থামান" : quran ? "তিলাওয়াত শুনুন" : "আরবি শুনুন";
  const bnLabel = playing === "bn" ? "অনুবাদ থামান" : "অনুবাদ শুনুন";

  if (bar) {
    const B = ({ label, onClick, on, children }: { label: string; onClick: () => void; on?: boolean; children: React.ReactNode }) => (
      <button type="button" onClick={onClick} aria-label={label} title={label} aria-pressed={on} className={cn(btn, on && "bg-[#e7f3fa] text-primary")}>{children}</button>
    );
    return (
      <div className={cn("flex flex-wrap items-center gap-0.5", className)}>
        {ar && <B label={arLabel} onClick={() => listen("ar")} on={playing === "ar"}>{playIcon("ar", Play)}</B>}
        {bn && <B label={bnLabel} onClick={() => listen("bn")} on={playing === "bn"}>{playIcon("bn", Languages)}</B>}
        {ar && pid && <B label="মুখস্থ যাচাই" onClick={() => emit({ pid, type: "test" })}><Mic className="size-4" /></B>}
        {bookmark && <BookmarkButton refKey={bookmark} />}
        <B label={copied ? "কপি হয়েছে" : "কপি করুন"} onClick={copy}>{copied ? <Check className="size-4 text-[#2f9e6b]" /> : <Copy className="size-4" />}</B>
        {path && <Link href={path} aria-label="আলাদা পাতায় খুলুন" title="আলাদা পাতায় খুলুন" className={btn}><ExternalLink className="size-4" /></Link>}
        <B label="ছবি হিসেবে শেয়ার" onClick={image}><Camera className="size-4" /></B>
        <B label="শেয়ার করুন" onClick={share}><Share2 className="size-4" /></B>
        <B label="পড়া ও শোনার সেটিং" onClick={openReadingSettings}><Settings2 className="size-4" /></B>
      </div>
    );
  }

  const item = "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left hover:bg-muted";
  return (
    <div className={cn("relative flex items-center", className)}>
      {ar && (
        <button type="button" onClick={() => listen("ar")} aria-pressed={playing === "ar"} aria-label={arLabel} title={arLabel} className={cn(btn, playing === "ar" && "bg-[#e7f3fa] text-primary")}>
          {playIcon("ar", Play)}
        </button>
      )}
      {!ar && bn && (
        <button type="button" onClick={() => listen("bn")} aria-pressed={playing === "bn"} aria-label={bnLabel} title={bnLabel} className={cn(btn, playing === "bn" && "bg-[#e7f3fa] text-primary")}>
          {playIcon("bn", Play)}
        </button>
      )}
      {ar && pid && (
        <button type="button" onClick={() => emit({ pid, type: "test" })} aria-label="মুখস্থ যাচাই" title="মুখস্থ যাচাই" className={btn}><Mic className="size-4" /></button>
      )}
      {bookmark && <BookmarkButton refKey={bookmark} />}
      <div ref={menu} className="relative">
        <button type="button" onClick={() => setMore((v) => !v)} aria-haspopup="menu" aria-expanded={more} aria-label="আরও" title="আরও" className={btn}>{copied ? <Check className="size-4 text-[#2f9e6b]" /> : <MoreHorizontal className="size-4" />}</button>
        {more && (
          <div role="menu" className="absolute right-0 top-full z-30 mt-1 w-56 overflow-hidden rounded-xl border bg-card p-1 text-[14px] shadow-[0_2px_12px_rgba(0,0,0,0.12)]">
            {ar && bn && <button role="menuitem" type="button" onClick={() => { setMore(false); listen("bn"); }} className={item}><Languages className="size-4 text-primary" />{bnLabel}</button>}
            <button role="menuitem" type="button" onClick={() => { setMore(false); copy(); }} className={item}><Copy className="size-4 text-primary" />কপি করুন</button>
            <button role="menuitem" type="button" onClick={() => { setMore(false); image(); }} className={item}><Camera className="size-4 text-primary" />ছবি হিসেবে শেয়ার</button>
            <button role="menuitem" type="button" onClick={() => { setMore(false); share(); }} className={item}><Share2 className="size-4 text-primary" />লিংক শেয়ার করুন</button>
            <button role="menuitem" type="button" onClick={() => { setMore(false); openReadingSettings(); }} className={item}><Settings2 className="size-4 text-primary" />পড়া ও শোনার সেটিং</button>
          </div>
        )}
      </div>
    </div>
  );
}
