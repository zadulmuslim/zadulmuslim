"use client";

import { useState } from "react";
import { Bookmark, BookmarkCheck, Check, Copy, Settings2, Share2 } from "lucide-react";
import { BookmarkLoginPrompt, useBookmarks } from "@/components/account/use-bookmarks";
import { openReadingSettings } from "@/components/reading/reading-prefs";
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

/** Bookmark, copy, share and reading settings for any Arabic passage. */
export function ArabicActions({ text, path, title, bookmark, className }: { text: string; path?: string; title?: string; bookmark?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const url = () => (path ? `${location.origin}${path}` : location.href.split("#")[0]!);
  async function copy() {
    try {
      await navigator.clipboard.writeText(`${text}\n${url()}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  }
  async function share() {
    if (navigator.share) { try { await navigator.share({ title: title ?? document.title, text: text.slice(0, 220), url: url() }); } catch {} } else copy();
  }
  return (
    <div className={cn("flex items-center", className)}>
      {bookmark && <BookmarkButton refKey={bookmark} />}
      <button type="button" onClick={copy} aria-label="কপি করুন" title="কপি করুন" className={btn}>{copied ? <Check className="size-4 text-[#2f9e6b]" /> : <Copy className="size-4" />}</button>
      <button type="button" onClick={share} aria-label="শেয়ার করুন" title="শেয়ার করুন" className={btn}><Share2 className="size-4" /></button>
      <button type="button" onClick={openReadingSettings} aria-label="পড়ার সেটিং" title="পড়ার সেটিং" className={btn}><Settings2 className="size-4" /></button>
    </div>
  );
}
