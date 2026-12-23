import Link from "next/link";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { cn, toBnDigits } from "@/lib/utils";
import { GoToPage, PageSize } from "./pagination-controls";

const fmt = (n: number) => toBnDigits(n.toLocaleString("en-IN"));

/** Page numbers to show: first, last, the current page and two either side, with gaps as "…". */
function pages(page: number, count: number): (number | "gap")[] {
  const set = new Set([1, count]);
  for (let p = page - 2; p <= page + 2; p++) if (p >= 1 && p <= count) set.add(p);
  if (page <= 4) for (let p = 1; p <= Math.min(count, 5); p++) set.add(p);
  if (page >= count - 3) for (let p = Math.max(1, count - 4); p <= count; p++) set.add(p);
  const list = [...set].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  list.forEach((p, i) => {
    if (i && p - list[i - 1]! > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

/**
 * Site-wide pagination: first / back / numbers with gaps / next / last, the range shown
 * ("১–২০ / মোট ১,২৫০"), a jump-to-page box, and optionally a page-size picker.
 */
export function Pagination({ page, pageCount, makeHref, total, pageSize, sizeOptions }: {
  page: number; pageCount: number; makeHref: (p: number) => string; total?: number; pageSize?: number; sizeOptions?: number[];
}) {
  if (pageCount <= 1 && !sizeOptions) return null;
  const box = "inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-lg border bg-white px-2 text-sm sm:h-10 sm:min-w-10 sm:px-3 font-medium text-[#0d3550] transition-colors hover:border-primary hover:text-primary";
  const off = "pointer-events-none opacity-40";
  const Item = ({ to, disabled, label, children, className }: { to: number; disabled?: boolean; label: string; children: React.ReactNode; className?: string }) =>
    disabled ? <span aria-disabled className={cn(box, off, className)}>{children}</span>
      : <Link href={makeHref(to)} aria-label={label} className={cn(box, className)}>{children}</Link>;

  return (
    <nav aria-label="পৃষ্ঠা নির্বাচন" className="mt-8 flex flex-col items-center gap-3">
      {pageCount > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5">
          <Item to={1} disabled={page === 1} label="প্রথম পৃষ্ঠা" className="hidden sm:inline-flex"><ChevronsLeft className="size-4" aria-hidden /><span className="hidden md:inline">প্রথম</span></Item>
          <Item to={page - 1} disabled={page === 1} label="আগের পৃষ্ঠা"><ChevronLeft className="size-4" aria-hidden /><span className="hidden sm:inline">আগের</span></Item>
          {pages(page, pageCount).map((p, i) =>
            p === "gap" ? <span key={`g${i}`} className={cn(box, "pointer-events-none px-2")} aria-hidden>…</span>
              : p === page ? <span key={p} aria-current="page" className={cn(box, "border-primary bg-primary font-bold text-white hover:text-white")}>{toBnDigits(p)}</span>
                : <Link key={p} href={makeHref(p)} aria-label={`পৃষ্ঠা ${toBnDigits(p)}`} className={cn(box, Math.abs(p - page) === 2 && p !== 1 && p !== pageCount && "hidden sm:inline-flex")}>{toBnDigits(p)}</Link>,
          )}
          <Item to={page + 1} disabled={page === pageCount} label="পরের পৃষ্ঠা"><span className="hidden sm:inline">পরের</span><ChevronRight className="size-4" aria-hidden /></Item>
          <Item to={pageCount} disabled={page === pageCount} label="শেষ পৃষ্ঠা" className="hidden sm:inline-flex"><span className="hidden md:inline">শেষ</span><ChevronsRight className="size-4" aria-hidden /></Item>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
        {total != null && pageSize != null && total > 0 && (
          <span className="text-sm text-muted-foreground">{fmt((page - 1) * pageSize + 1)}–{fmt(Math.min(total, page * pageSize))} / মোট {fmt(total)}</span>
        )}
        {pageCount > 5 && <GoToPage page={page} pageCount={pageCount} />}
        {sizeOptions && pageSize != null && <PageSize size={pageSize} options={sizeOptions} />}
      </div>
    </nav>
  );
}
