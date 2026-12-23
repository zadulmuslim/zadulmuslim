"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, ChevronRight, LayoutGrid, PenLine } from "lucide-react";
import { navGroups } from "@/config/site";
import { iconFor } from "./nav-icons";
import { cn } from "@/lib/utils";

/**
 * Desktop "আরও" panel. One column per group with the same anatomy:
 * heading + one-line description, then either tool rows (icon, name, purpose)
 * or a plain topic list, closed by a "সব দেখুন" link. The ask card sits in
 * its own footer strip.
 */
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
    <div ref={root} className="hidden h-full lg:block">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="more-menu"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "relative flex h-full w-[76px] flex-col items-center justify-center gap-0.5 text-[12px] leading-none",
          open ? "text-foreground after:absolute after:inset-x-1 after:bottom-0 after:h-0.5 after:bg-foreground" : "text-muted-foreground hover:text-foreground",
        )}
      >
        <LayoutGrid className="size-[22px]" strokeWidth={1.8} aria-hidden />
        <span className="inline-flex items-center">আরও <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} aria-hidden /></span>
      </button>

      {open && (
        <div id="more-menu" className="absolute inset-x-0 top-full z-40 border-b bg-card shadow-[0_12px_32px_rgb(0_0_0/0.10)]">
          <div className="mx-auto grid max-w-6xl grid-cols-4 divide-x px-4">
            {navGroups.map((g) => {
              const links = g.columns.flatMap((c) => c.links);
              const tools = links.filter((l) => l.description);
              const topics = links.filter((l) => !l.description && l.href !== g.href);
              return (
                <section key={g.label} aria-labelledby={`mg-${g.href}`} className="flex flex-col px-5 py-6 first:pl-0 last:pr-0">
                  <h2 id={`mg-${g.href}`} className="text-base font-semibold">{g.label}</h2>
                  <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">{g.description}</p>

                  {tools.length > 0 ? (
                    <ul className="mt-4 space-y-1">
                      {tools.map((l) => {
                        const Icon = iconFor(l.href);
                        return (
                          <li key={l.href + l.label}>
                            <Link href={l.href} className="group flex items-start gap-3 rounded-md p-2 -mx-2 hover:bg-secondary">
                              <span className="grid size-8 shrink-0 place-items-center rounded-md bg-secondary text-primary group-hover:bg-card">
                                <Icon className="size-[18px]" aria-hidden />
                              </span>
                              <span className="min-w-0">
                                <span className="block text-sm font-medium leading-snug">{l.label}</span>
                                <span className="block text-xs leading-snug text-muted-foreground">{l.description}</span>
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <ul className="mt-4 space-y-0.5">
                      {topics.map((l) => (
                        <li key={l.href + l.label}>
                          <Link href={l.href} className="-mx-2 block rounded-md px-2 py-1.5 text-sm hover:bg-secondary hover:text-primary">{l.label}</Link>
                        </li>
                      ))}
                    </ul>
                  )}

                  <Link href={g.href} className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-primary hover:underline">
                    সব দেখুন <ChevronRight className="size-4" aria-hidden />
                  </Link>
                </section>
              );
            })}
          </div>
          <div className="border-t bg-muted">
            <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3.5">
              <span className="grid size-9 place-items-center rounded-full bg-card text-primary ring-1 ring-border"><PenLine className="size-[18px]" aria-hidden /></span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">আপনার কোনো প্রশ্ন আছে?</p>
                <p className="text-xs text-muted-foreground">নাম গোপন রেখেও আলেমগণকে প্রশ্ন পাঠাতে পারেন। উত্তর প্রকাশিত হলে ইমেইলে জানানো হবে।</p>
              </div>
              <Link href="/ask" className="rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-white hover:bg-primary/90">প্রশ্ন করুন</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
