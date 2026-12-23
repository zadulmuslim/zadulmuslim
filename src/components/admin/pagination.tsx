import Link from "next/link";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { cn, toBnDigits } from "@/lib/utils";

/** Page numbers around the current one (`near` either side), plus first and last, with "…" gaps. */
function pages(page: number, count: number, near: number): (number | "gap")[] {
  const set = new Set([1, count]);
  for (let p = page - near; p <= page + near; p++) if (p >= 1 && p <= count) set.add(p);
  const list = [...set].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  list.forEach((p, i) => {
    if (i && p - list[i - 1]! > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

/**
 * Site-wide pagination, always a single line: phones get ‹ 1 … 4 … 9 ›,
 * larger screens add the neighbours of the current page and first/last.
 * (Extra props are accepted for older callers and ignored.)
 */
export function Pagination({ page, pageCount, makeHref }: { page: number; pageCount: number; makeHref: (p: number) => string; total?: number; pageSize?: number; sizeOptions?: number[] }) {
  if (pageCount <= 1) return null;
  const box = "inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#dde5ec] bg-white text-[15px] font-semibold text-[#0d3550] transition-colors hover:border-primary hover:text-primary sm:size-12 sm:rounded-2xl sm:text-base";
  const off = "pointer-events-none bg-[#f4f6f8] text-[#9aabb8]";
  const Arrow = ({ to, disabled, label, children, className }: { to: number; disabled: boolean; label: string; children: React.ReactNode; className?: string }) =>
    disabled ? <span aria-disabled className={cn(box, off, className)}>{children}</span>
      : <Link href={makeHref(to)} aria-label={label} title={label} className={cn(box, className)}>{children}</Link>;

  const full = pages(page, pageCount, 1);
  const short = pages(page, pageCount, 0);
  const render = (list: (number | "gap")[], cls: string) =>
    list.map((p, i) =>
      p === "gap" ? <span key={`g${i}`} aria-hidden className={cn("inline-flex h-10 w-5 shrink-0 items-end justify-center pb-2 text-[#0d3550] sm:h-12 sm:w-6", cls)}>…</span>
        : p === page ? <span key={p} aria-current="page" className={cn(box, "border-primary bg-primary font-bold text-white hover:text-white", cls)}>{toBnDigits(p)}</span>
          : <Link key={p} href={makeHref(p)} aria-label={`পৃষ্ঠা ${toBnDigits(p)}`} className={cn(box, cls)}>{toBnDigits(p)}</Link>,
    );

  return (
    <nav aria-label="পৃষ্ঠা নির্বাচন" className="mt-8 flex flex-nowrap items-center justify-center gap-1.5 sm:gap-2">
      <Arrow to={1} disabled={page === 1} label="প্রথম পৃষ্ঠা" className="hidden sm:inline-flex"><ChevronsLeft className="size-4" aria-hidden /></Arrow>
      <Arrow to={page - 1} disabled={page === 1} label="আগের পৃষ্ঠা"><ChevronLeft className="size-5" aria-hidden /></Arrow>
      {render(short, "sm:hidden")}
      {render(full, "hidden sm:inline-flex")}
      <Arrow to={page + 1} disabled={page === pageCount} label="পরের পৃষ্ঠা"><ChevronRight className="size-5" aria-hidden /></Arrow>
      <Arrow to={pageCount} disabled={page === pageCount} label="শেষ পৃষ্ঠা" className="hidden sm:inline-flex"><ChevronsRight className="size-4" aria-hidden /></Arrow>
    </nav>
  );
}
