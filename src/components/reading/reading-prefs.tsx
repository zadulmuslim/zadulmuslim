"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { bootPrefs } from "@/components/reading/prefs";
import { PrefsForm, type PrefsFocus } from "@/components/reading/prefs-form";
import { useViewer } from "@/components/layout/viewer";

const EVENT = "zm-reading-settings";
/** Opens the settings sheet from anywhere. */
export const openReadingSettings = () => window.dispatchEvent(new Event(EVENT));

/** Mounted once in the site layout: applies saved (and account) settings and hosts the quick sheet. */
export function ReadingPrefs() {
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const pathname = usePathname();
  const viewer = useViewer();
  const focus: PrefsFocus = pathname.startsWith("/quran") ? "quran" : /^\/(articles|qa|seerah|biography)/.test(pathname) ? "reading" : "arabic";
  const CONTEXT: Record<PrefsFocus, string> = { quran: "কুরআন পড়া ও তিলাওয়াতের জন্য", arabic: "হাদীস, দু'আ ও আরবি পড়ার জন্য", reading: "লেখা পড়া ও শোনার জন্য" };
  const first = viewer.status === "signed-in" ? (viewer.name?.split(" ")[0] ?? "") : "";
  useEffect(() => {
    bootPrefs().then((r) => setSignedIn(r.signedIn));
    const onOpen = () => setOpen(true);
    window.addEventListener(EVENT, onOpen);
    return () => window.removeEventListener(EVENT, onOpen);
  }, []);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[#0b2233]/55 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div role="dialog" aria-modal="true" aria-labelledby="rp-title" className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-[#f4f6f8] shadow-[0_2px_12px_rgba(0,0,0,0.12)] sm:rounded-3xl">
        <div className="flex shrink-0 items-center gap-3 border-b bg-white px-5 pb-3.5 pt-4">
          <div className="min-w-0 flex-1">
            <h2 id="rp-title" className="text-lg font-bold text-[#0d3550]">{first ? `${first}, আপনার সেটিং` : "পড়া ও শোনার সেটিং"}</h2>
            <p className="text-[13px] text-muted-foreground">{CONTEXT[focus]} দরকারি সেটিং আগে</p>
          </div>
          <button type="button" onClick={() => setOpen(false)} aria-label="বন্ধ করুন" className="grid size-9 place-items-center rounded-full hover:bg-muted"><X className="size-5" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
        <PrefsForm focus={focus} />
        <p className="mt-3 rounded-2xl border bg-white px-4 py-3 text-[13.5px] text-muted-foreground">
          {signedIn ? <>সেটিং আপনার অ্যাকাউন্টে সংরক্ষিত হচ্ছে, সব ডিভাইসে একই থাকবে। <Link href="/account/settings" onClick={() => setOpen(false)} className="font-semibold text-primary hover:underline">সব কাস্টমাইজেশন</Link></>
            : <><Link href="/login?next=/account/settings" onClick={() => setOpen(false)} className="font-semibold text-primary hover:underline">লগইন করুন</Link>, তাহলে সেটিং অ্যাকাউন্টে থাকবে এবং সব ডিভাইসে একই দেখাবে।</>}
        </p>
        </div>
        <div className="shrink-0 border-t bg-white px-4 py-3">
          <button type="button" onClick={() => setOpen(false)} className="h-11 w-full rounded-full bg-primary text-[15px] font-semibold text-white">ঠিক আছে</button>
        </div>
      </div>
    </div>
  );
}
