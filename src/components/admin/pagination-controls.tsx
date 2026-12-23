"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { toBnDigits } from "@/lib/utils";

const toLatin = (s: string) => s.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));

function withParams(set: Record<string, string>) {
  const url = new URL(window.location.href);
  for (const [k, v] of Object.entries(set)) url.searchParams.set(k, v);
  return `${url.pathname}?${url.searchParams.toString()}`;
}

/** "পৃষ্ঠা [ ] যান" – jump straight to a page. */
export function GoToPage({ page, pageCount }: { page: number; pageCount: number }) {
  const router = useRouter();
  const [v, setV] = useState(toBnDigits(page));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const n = Math.min(pageCount, Math.max(1, Number(toLatin(v)) || 1));
        router.push(withParams({ page: String(n) }));
      }}
      className="flex items-center gap-2 text-sm"
    >
      <label htmlFor="goto-page" className="text-muted-foreground">পৃষ্ঠা</label>
      <input id="goto-page" inputMode="numeric" value={v} onChange={(e) => setV(e.target.value)} className="h-10 w-16 rounded-lg border bg-white px-2 text-center text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" />
      <button className="h-10 rounded-lg px-2 font-bold text-[#0d3550] hover:text-primary">যান</button>
    </form>
  );
}

/** "প্রতি পৃষ্ঠায় [২০ ▾]" – changes ?size and goes back to page 1. */
export function PageSize({ size, options }: { size: number; options: number[] }) {
  const router = useRouter();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-muted-foreground">প্রতি পৃষ্ঠায়</span>
      <span className="relative">
        <select value={size} onChange={(e) => router.push(withParams({ size: e.target.value, page: "1" }))}
          className="h-10 appearance-none rounded-lg border bg-white pl-3 pr-8 text-sm outline-none focus:border-primary">
          {options.map((o) => <option key={o} value={o}>{toBnDigits(o)}</option>)}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      </span>
    </label>
  );
}
