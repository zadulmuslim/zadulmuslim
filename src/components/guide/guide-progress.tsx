"use client";

import { useCallback, useEffect, useState } from "react";
import { Check } from "lucide-react";
import { useViewer } from "@/components/layout/viewer";
import { useDialog } from "@/components/ui/dialogs";
import { cn, toBnDigits } from "@/lib/utils";

const EVENT = "zm-guide-progress";
/** "zm-salat-progress" -> "salat": the prefix of this guide's refs in the account. */
const guideId = (storageKey: string) => storageKey.replace(/^zm-|-progress$/g, "");

function readLocal(key: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

// One shared copy of the signed-in reader's guide progress per page load.
let accountCache: Promise<string[]> | null = null;
async function loadAccount(): Promise<string[]> {
  accountCache ??= fetch("/api/bookmarks?kind=guide", { cache: "no-store", credentials: "same-origin" }).then((r) => r.json()).then((d: { refs?: string[] }) => d.refs ?? []).catch(() => []);
  return accountCache;
}
async function sendAccount(add: string[], remove: string[]) {
  await fetch("/api/bookmarks", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ kind: "guide", add, remove }) });
}

/**
 * Chapters marked as read. Signed in: saved to the account (and anything marked in this
 * browser before signing in moves there). Signed out: kept in this browser.
 */
export function useGuideProgress(storageKey: string) {
  const viewer = useViewer();
  const id = guideId(storageKey);
  const [done, setDone] = useState<string[]>([]);
  const dialog = useDialog();

  const sync = useCallback(async () => {
    if (viewer.status === "signed-in") {
      const local = readLocal(storageKey);
      if (local.length) {
        await sendAccount(local.map((s) => `${id}:${s}`), []).catch(() => {});
        try { localStorage.removeItem(storageKey); } catch {}
        accountCache = null;
      }
      const refs = await loadAccount();
      setDone(refs.filter((r) => r.startsWith(`${id}:`)).map((r) => r.slice(id.length + 1)));
    } else if (viewer.status === "anonymous") {
      setDone(readLocal(storageKey));
    }
  }, [viewer.status, storageKey, id]);

  useEffect(() => {
    sync();
    const on = () => sync();
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, [sync]);

  const toggle = async (slug: string) => {
    const isDone = done.includes(slug);
    if (isDone && !(await dialog.confirm({ title: "শেষ করা চিহ্ন সরাবেন?", message: "এই অধ্যায়টি আবার অসম্পূর্ণ দেখাবে।", tone: "danger", confirmText: "চিহ্ন সরান", cancelText: "রেখে দিন" }))) return;
    if (viewer.status === "signed-in") {
      const ref = `${id}:${slug}`;
      setDone((d) => (isDone ? d.filter((s) => s !== slug) : [...d, slug]));
      await sendAccount(isDone ? [] : [ref], isDone ? [ref] : []).catch(() => {});
      accountCache = null;
    } else {
      const cur = readLocal(storageKey);
      const next = isDone ? cur.filter((s) => s !== slug) : [...cur, slug];
      try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch {}
    }
    window.dispatchEvent(new Event(EVENT));
  };
  return { done, toggle, signedIn: viewer.status === "signed-in" };
}

/** "পড়া শেষ" toggle at the end of a chapter. */
export function MarkDone({ storageKey, slug }: { storageKey: string; slug: string }) {
  const { done, toggle, signedIn } = useGuideProgress(storageKey);
  const isDone = done.includes(slug);
  return (
    <div className="text-center">
      <button
        type="button"
        onClick={() => toggle(slug)}
        aria-pressed={isDone}
        className={cn("inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-[15px] font-semibold transition-colors", isDone ? "border-[#1f8a5b] bg-[#e9f6ef] text-[#1f6b47]" : "bg-card text-[#0d3550] hover:border-primary")}
      >
        <Check className="size-4" aria-hidden />
        {isDone ? "পড়া শেষ হয়েছে" : "পড়া শেষ চিহ্নিত করুন"}
      </button>
      {!signedIn && <p className="mt-2 text-[13px] text-muted-foreground">লগইন করলে অগ্রগতি অ্যাকাউন্টে জমা থাকবে, সব ডিভাইসে দেখা যাবে।</p>}
    </div>
  );
}

/** Small tick beside a chapter that has been marked as read. */
export function DoneTick({ storageKey, slug }: { storageKey: string; slug: string }) {
  const { done } = useGuideProgress(storageKey);
  if (!done.includes(slug)) return null;
  return <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[#1f8a5b] text-white" aria-label="পড়া শেষ"><Check className="size-3" /></span>;
}

export function ProgressBar({ storageKey, total }: { storageKey: string; total: number }) {
  const { done } = useGuideProgress(storageKey);
  const n = Math.min(done.length, total);
  return (
    <div className="mx-auto mt-4 max-w-sm">
      <div className="mb-1 flex justify-between text-[13px] text-muted-foreground"><span>আপনার অগ্রগতি</span><span>{toBnDigits(n)}/{toBnDigits(total)} অধ্যায়</span></div>
      <div className="h-2 overflow-hidden rounded-full bg-[#e3e9ed]"><div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${(n / total) * 100}%` }} /></div>
    </div>
  );
}
