"use client";
import { useState } from "react";
import { Check, Send } from "lucide-react";

/** Share from a feed card: native sheet on phones, copy link elsewhere. */
export function PostShare({ title, href }: { title: string; href: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        const url = new URL(href, window.location.origin).toString();
        if (navigator.share) return void navigator.share({ title, url }).catch(() => undefined);
        await navigator.clipboard.writeText(url).catch(() => undefined);
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }}
      className="flex flex-1 items-center justify-center gap-1.5 rounded-md py-2.5 hover:bg-muted"
    >
      {copied ? <Check className="size-[18px] text-primary" aria-hidden /> : <Send className="size-[18px]" aria-hidden />}
      {copied ? "লিংক কপি হয়েছে" : "শেয়ার"}
    </button>
  );
}
