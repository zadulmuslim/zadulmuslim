"use client";
import { useGuideProgress } from "@/components/guide/guide-progress";
import { toBnDigits } from "@/lib/utils";

/** A one-line progress bar for a learning guide (shown once the reader has started). */
export function ProgressBarMini({ storageKey, total }: { storageKey: string; total: number }) {
  const { done } = useGuideProgress(storageKey);
  if (!done.length) return null;
  const n = Math.min(done.length, total);
  return (
    <span className="mt-1.5 flex items-center gap-2">
      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#e3e9ed]"><span className="block h-full rounded-full bg-primary" style={{ width: `${(n / total) * 100}%` }} /></span>
      <span className="text-[11px] tabular-nums text-muted-foreground">{toBnDigits(n)}/{toBnDigits(total)}</span>
    </span>
  );
}
