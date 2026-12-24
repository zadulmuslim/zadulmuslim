"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { bootPrefs } from "@/components/reading/prefs";
import { PrefsForm } from "@/components/reading/prefs-form";

const EVENT = "zm-reading-settings";
/** Opens the settings sheet from anywhere. */
export const openReadingSettings = () => window.dispatchEvent(new Event(EVENT));

/** Mounted once in the site layout: applies saved (and account) settings and hosts the quick sheet. */
export function ReadingPrefs() {
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    bootPrefs().then((r) => setSignedIn(r.signedIn));
    const onOpen = () => setOpen(true);
    window.addEventListener(EVENT, onOpen);
    return () => window.removeEventListener(EVENT, onOpen);
  }, []);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[#0b2233]/55 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div role="dialog" aria-modal="true" aria-labelledby="rp-title" className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.12)] sm:rounded-3xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="rp-title" className="text-xl font-bold text-[#0d3550]">পড়া ও শোনার সেটিং</h2>
          <button type="button" onClick={() => setOpen(false)} aria-label="বন্ধ করুন" className="grid size-9 place-items-center rounded-full hover:bg-muted"><X className="size-5" /></button>
        </div>
        <PrefsForm />
        <p className="mt-5 rounded-xl bg-[#f4f8fa] px-4 py-3 text-[13.5px] text-muted-foreground">
          {signedIn ? <>সেটিং আপনার অ্যাকাউন্টে সংরক্ষিত হচ্ছে, সব ডিভাইসে একই থাকবে। <Link href="/account/settings" onClick={() => setOpen(false)} className="font-semibold text-primary hover:underline">সব কাস্টমাইজেশন</Link></>
            : <><Link href="/login?next=/account/settings" onClick={() => setOpen(false)} className="font-semibold text-primary hover:underline">লগইন করুন</Link>, তাহলে সেটিং অ্যাকাউন্টে থাকবে এবং সব ডিভাইসে একই দেখাবে।</>}
        </p>
        <button type="button" onClick={() => setOpen(false)} className="mt-4 h-11 w-full rounded-xl bg-primary text-[15px] font-semibold text-white">ঠিক আছে</button>
      </div>
    </div>
  );
}
