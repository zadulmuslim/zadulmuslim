"use client";
import Link from "next/link";
import { PenLine } from "lucide-react";
import { useViewer } from "./viewer";

/** Phones, right end of the top bar: "লগইন" for guests, "প্রশ্ন করুন" for signed-in readers. */
export function HeaderAction() {
  const viewer = useViewer();
  if (viewer.status === "loading") return <span className="h-9 w-[68px] shrink-0 lg:hidden" aria-hidden />;
  if (viewer.status === "anonymous") {
    return (
      <Link href="/login" className="inline-flex h-9 shrink-0 items-center rounded-full border border-primary px-4 text-sm font-semibold text-primary hover:bg-secondary lg:hidden">
        লগইন
      </Link>
    );
  }
  return (
    <Link href="/ask" aria-label="প্রশ্ন করুন" className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden">
      <PenLine className="size-5" />
    </Link>
  );
}
