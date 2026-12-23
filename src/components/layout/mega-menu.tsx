"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, LayoutGrid, PenLine } from "lucide-react";
import { navGroups } from "@/config/site";
import { iconFor } from "./nav-icons";
import { cn } from "@/lib/utils";

/** Desktop "আরও" panel: every section grouped, plus the ask-a-question card. */
export function MegaMenu() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [open]);

  return (
    <div ref={root} className="relative hidden h-full lg:block">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="more-menu"
        onClick={() => setOpen((v) => !v)}
        className={cn("flex h-full w-[76px] flex-col items-center justify-center gap-0.5 text-[12px] leading-none", open ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
      >
        <LayoutGrid className="size-[22px]" strokeWidth={1.8} aria-hidden />
        <span className="inline-flex items-center">আরও <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} aria-hidden /></span>
      </button>

      {open && (
        <div id="more-menu" className="absolute right-0 top-full z-40 mt-1 w-[min(720px,90vw)] overflow-hidden rounded-lg border bg-card shadow-[0_4px_24px_rgb(0_0_0/0.12)]">
          <div className="grid gap-x-6 gap-y-5 p-5 sm:grid-cols-2">
            {navGroups.map((g) => (
              <section key={g.label} aria-labelledby={`mg-${g.href}`}>
                <h2 id={`mg-${g.href}`} className="mb-1.5 text-[15px] font-semibold">{g.label}</h2>
                {(() => {
                  const links = g.columns.flatMap((c) => c.links);
                  const main = links.filter((l) => l.description);
                  const topics = links.filter((l) => !l.description);
                  return (
                    <>
                      {main.length > 0 && (
                        <ul>
                          {main.map((l) => {
                            const Icon = iconFor(l.href);
                            return (
                              <li key={l.href + l.label}>
                                <Link href={l.href} className="flex items-start gap-3 rounded-md px-2 py-1.5 hover:bg-secondary">
                                  <Icon className="mt-1 size-[18px] shrink-0 text-primary" aria-hidden />
                                  <span className="min-w-0">
                                    <span className="block text-sm font-medium">{l.label}</span>
                                    <span className="block text-xs text-muted-foreground">{l.description}</span>
                                  </span>
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                      {topics.length > 0 && (
                        <ul className="flex flex-wrap gap-1.5 px-2 pt-1">
                          {topics.map((l) => (
                            <li key={l.href + l.label}>
                              <Link href={l.href} className="inline-block rounded-full border px-3 py-1 text-[13px] hover:border-primary hover:text-primary">{l.label}</Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  );
                })()}
              </section>
            ))}
          </div>
          <Link href="/ask" className="flex items-center gap-3 border-t bg-muted px-5 py-3.5 hover:bg-secondary">
            <PenLine className="size-5 text-primary" aria-hidden />
            <span>
              <span className="block text-sm font-semibold">আলেমগণকে প্রশ্ন করুন</span>
              <span className="block text-xs text-muted-foreground">নাম গোপন রেখেও প্রশ্ন পাঠাতে পারেন</span>
            </span>
          </Link>
        </div>
      )}
    </div>
  );
}
