"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { BookmarkCheck, X } from "lucide-react";
import { useViewer } from "@/components/layout/viewer";
import { useDialog } from "@/components/ui/dialogs";

const UNDO: Record<Kind, { title: string; message: string; confirmText: string }> = {
  quran: { title: "বুকমার্ক সরাবেন?", message: "আয়াতটি আপনার সংগ্রহ থেকে সরে যাবে।", confirmText: "সরিয়ে দিন" },
  hadith: { title: "বুকমার্ক সরাবেন?", message: "হাদীসটি আপনার সংগ্রহ থেকে সরে যাবে।", confirmText: "সরিয়ে দিন" },
  name: { title: "প্রিয় তালিকা থেকে সরাবেন?", message: "নামটি আপনার প্রিয় তালিকা থেকে সরে যাবে।", confirmText: "সরিয়ে দিন" },
  guide: { title: "শেষ করা চিহ্ন সরাবেন?", message: "এই অধ্যায়টি আবার অসম্পূর্ণ দেখাবে।", confirmText: "চিহ্ন সরান" },
};

export type Kind = "quran" | "hadith" | "name" | "guide";
/** Bookmarks made on this browser before the account system; moved into the account at sign-in. */
const LEGACY: Record<Kind, string> = { quran: "zm-quran-bookmarks", hadith: "zm-hadith-bookmarks", name: "zm-name-favourites", guide: "zm-guide-progress-legacy" };

async function send(kind: Kind, add: string[], remove: string[]) {
  const res = await fetch("/api/bookmarks", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ kind, add, remove }) });
  if (!res.ok) throw new Error(String(res.status));
}

/**
 * Bookmarks saved to the reader's account. Signed-out readers are asked to log in
 * (needLogin), since a bookmark kept in one browser is lost on any other device.
 */
export function useBookmarks(kind: Kind) {
  const viewer = useViewer();
  const [refs, setRefs] = useState<string[]>([]);
  const [needLogin, setNeedLogin] = useState(false);
  const dialog = useDialog();

  useEffect(() => {
    if (viewer.status !== "signed-in") return;
    let cancelled = false;
    (async () => {
      try {
        let legacy: string[] = [];
        try { legacy = JSON.parse(localStorage.getItem(LEGACY[kind]) ?? "[]"); } catch {}
        if (Array.isArray(legacy) && legacy.length) {
          await send(kind, legacy.slice(0, 500), []);
          try { localStorage.removeItem(LEGACY[kind]); } catch {}
        }
        const res = await fetch(`/api/bookmarks?kind=${kind}`, { cache: "no-store", credentials: "same-origin" });
        const data = (await res.json()) as { refs: string[] };
        if (!cancelled) setRefs(data.refs ?? []);
      } catch {}
    })();
    return () => { cancelled = true; };
  }, [viewer.status, kind]);

  const toggle = useCallback(async (ref: string) => {
    if (viewer.status !== "signed-in") { setNeedLogin(true); return; }
    const on = !refs.includes(ref);
    if (!on && !(await dialog.confirm({ ...UNDO[kind], tone: "danger", cancelText: "রেখে দিন" }))) return;
    setRefs((r) => (on ? [ref, ...r] : r.filter((x) => x !== ref)));
    send(kind, on ? [ref] : [], on ? [] : [ref]).catch(() => setRefs((r) => (on ? r.filter((x) => x !== ref) : [ref, ...r])));
  }, [viewer.status, refs, kind, dialog]);

  return { refs, toggle, needLogin, closeLogin: () => setNeedLogin(false), signedIn: viewer.status === "signed-in" };
}

/** Shown when a signed-out reader taps a bookmark. */
export function BookmarkLoginPrompt({ open, onClose, title = "বুকমার্ক রাখতে লগইন করুন", body = "বুকমার্ক আপনার অ্যাকাউন্টে জমা থাকে, তাই মোবাইল বা কম্পিউটার, যেকোনো ডিভাইস থেকে লগইন করলেই পাবেন।" }: { open: boolean; onClose: () => void; title?: string; body?: string }) {
  const pathname = usePathname() ?? "/";
  if (!open) return null;
  const next = encodeURIComponent(pathname + (typeof window !== "undefined" ? window.location.hash : ""));
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[#0b2233]/55 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="bm-login" className="w-full max-w-sm rounded-t-3xl bg-white p-6 text-center shadow-[0_2px_12px_rgba(0,0,0,0.12)] sm:rounded-3xl">
        <button type="button" onClick={onClose} aria-label="বন্ধ করুন" className="float-right -mr-2 -mt-2 grid size-9 place-items-center rounded-full hover:bg-muted"><X className="size-5" /></button>
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#e7f3fa] text-primary"><BookmarkCheck className="size-7" aria-hidden /></span>
        <h2 id="bm-login" className="mt-3 text-xl font-bold text-[#0d3550]">{title}</h2>
        <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">{body}</p>
        <div className="mt-5 grid gap-2">
          <Link href={`/login?next=${next}`} className="rounded-xl bg-primary py-3 font-semibold text-white hover:bg-primary/90">লগইন করুন</Link>
          <Link href={`/signup?next=${next}`} className="rounded-xl border py-3 font-semibold text-[#0d3550] hover:border-primary">নতুন অ্যাকাউন্ট খুলুন</Link>
        </div>
      </div>
    </div>
  );
}
