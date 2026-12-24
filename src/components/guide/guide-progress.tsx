"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { cn, toBnDigits } from "@/lib/utils";

const EVENT = "zm-guide-progress";

function read(key: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function useGuideProgress(key: string) {
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => {
    const sync = () => setDone(read(key));
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [key]);
  const toggle = (slug: string) => {
    const cur = read(key);
    const next = cur.includes(slug) ? cur.filter((s) => s !== slug) : [...cur, slug];
    try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
    window.dispatchEvent(new Event(EVENT));
  };
  return { done, toggle };
}

/** "পড়া শেষ" toggle at the end of a chapter. */
export function MarkDone({ storageKey, slug }: { storageKey: string; slug: string }) {
  const { done, toggle } = useGuideProgress(storageKey);
  const isDone = done.includes(slug);
  return (
    <button
      type="button"
      onClick={() => toggle(slug)}
      aria-pressed={isDone}
      className={cn("inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-[15px] font-semibold transition-colors", isDone ? "border-[#1f8a5b] bg-[#e9f6ef] text-[#1f6b47]" : "bg-card text-[#0d3550] hover:border-primary")}
    >
      <Check className="size-4" aria-hidden />
      {isDone ? "পড়া শেষ হয়েছে" : "পড়া শেষ চিহ্নিত করুন"}
    </button>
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
