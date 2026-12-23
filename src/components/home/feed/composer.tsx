"use client";
import Link from "next/link";
import { BookOpen, Clock, HandHeart, UserRound } from "lucide-react";
import { Avatar, useViewer } from "@/components/layout/viewer";

/** "Start a post" equivalent: the way into asking scholars a question. */
export function Composer() {
  const viewer = useViewer();
  return (
    <div className="surface px-4 pb-1 pt-3">
      <div className="flex items-center gap-2.5">
        {viewer.status === "signed-in" ? (
          <Avatar viewer={viewer} size={44} />
        ) : (
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground" aria-hidden><UserRound className="size-6" /></span>
        )}
        <Link href="/ask" className="flex h-11 min-w-0 flex-1 items-center rounded-full border border-input px-4 text-sm font-medium text-muted-foreground hover:bg-muted">
          আলেমগণের কাছে আপনার প্রশ্ন লিখুন
        </Link>
      </div>
      <div className="mt-1 flex justify-around text-sm font-medium text-muted-foreground">
        <Link href="/quran" className="flex items-center gap-2 rounded-md px-3 py-2.5 hover:bg-muted"><BookOpen className="size-5 text-primary" aria-hidden />কুরআন</Link>
        <Link href="/dua" className="flex items-center gap-2 rounded-md px-3 py-2.5 hover:bg-muted"><HandHeart className="size-5 text-accent" aria-hidden />দু&apos;আ</Link>
        <Link href="/prayer-times" className="flex items-center gap-2 rounded-md px-3 py-2.5 hover:bg-muted"><Clock className="size-5 text-[#3f7d4e]" aria-hidden />নামাজের সময়</Link>
      </div>
    </div>
  );
}
