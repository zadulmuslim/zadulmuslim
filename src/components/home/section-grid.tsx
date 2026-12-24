"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { SectionIcon } from "@/components/layout/nav-icons";
import { cn } from "@/lib/utils";

const VISIBLE = 12;

/** Home section tiles: the first twelve, the rest behind "আরো দেখুন". */
export function SectionGrid({ sections }: { sections: { label: string; href: string }[] }) {
  const [open, setOpen] = useState(false);
  const extra = sections.length > VISIBLE;
  return (
    <>
      <ul id="home-sections" className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6 lg:gap-4">
        {sections.map((s, i) => (
          <li key={s.href} className={cn(!open && i >= VISIBLE && "hidden")}>
            <Link href={s.href} className="group flex h-full flex-col items-center gap-2.5 rounded-2xl border border-[#e1ebf2] bg-white px-2 pb-3.5 pt-4 text-center transition-shadow hover:border-primary/30 hover:shadow-[0_2px_6px_rgba(0,0,0,0.1)]">
              <SectionIcon href={s.href} className="size-12 transition-transform group-hover:scale-105 lg:size-14" />
              <span className="text-[13.5px] font-semibold leading-tight text-[#0d3550] sm:text-[14.5px]">{s.label}</span>
            </Link>
          </li>
        ))}
      </ul>
      {extra && (
        <div className="mt-3 flex justify-center">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="home-sections"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#e1ebf2] bg-white px-5 text-[14.5px] font-semibold text-primary shadow-[0_1px_2px_rgba(0,0,0,0.1)] hover:border-primary/40"
          >
            {open ? "কম দেখুন" : "আরো দেখুন"}
            <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden />
          </button>
        </div>
      )}
    </>
  );
}
