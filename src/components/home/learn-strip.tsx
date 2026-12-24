"use client";
import Link from "next/link";
import { ProgressBarMini } from "@/components/home/progress-mini";
import { SectionIcon } from "@/components/layout/nav-icons";

const ITEMS = [
  { href: "/salat", title: "নামাজ শিক্ষা", hint: "ওযু থেকে সালাম, ১৪ অধ্যায়", key: "zm-salat-progress", total: 14 },
  { href: "/sunnah", title: "দৈনন্দিন সুন্নাহ", hint: "জীবনের প্রতিটি কাজে, ৯ অধ্যায়", key: "zm-sunnah-progress", total: 9 },
  { href: "/hajj", title: "হজ্জ ও উমরা", hint: "ইহরাম থেকে বিদায়, ৮ অধ্যায়", key: "zm-hajj-progress", total: 8 },
  { href: "/quiz", title: "ইসলামী কুইজ", hint: "খেলতে খেলতে শিখুন" },
] as const;

/** Home: the learning sections, with the reader's progress where they have one. */
export function LearnStrip() {
  return (
    <section aria-labelledby="learn-title" className="surface px-4 py-4 sm:px-6">
      <h2 id="learn-title" className="text-xl font-bold text-[#0d3550]">শিখুন ও আমল করুন</h2>
      <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {ITEMS.map((i) => (
          <li key={i.href}>
            <Link href={i.href} className="flex items-center gap-3 rounded-xl border border-[#e7eef3] p-3 hover:border-primary/40">
              <SectionIcon href={i.href} className="size-11" />
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold text-[#0d3550]">{i.title}</span>
                <span className="block truncate text-xs text-muted-foreground">{i.hint}</span>
                {"key" in i && <ProgressBarMini storageKey={i.key} total={i.total} />}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
