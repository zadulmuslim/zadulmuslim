"use client";
import Link from "next/link";
import { Avatar, useViewer } from "@/components/layout/viewer";
import { ROLE_LABEL_BN } from "@/lib/storage/categories";

/** Left-rail card: the signed-in reader's profile, or a welcome with sign-in for guests. */
export function IdentityCard() {
  const viewer = useViewer();
  if (viewer.status === "loading") return <div className="surface h-[178px] animate-pulse motion-reduce:animate-none" aria-hidden />;

  if (viewer.status === "anonymous") {
    return (
      <div className="surface overflow-hidden">
        <div className="cover-band h-14" aria-hidden />
        <div className="px-4 pb-4 pt-3">
          <p className="font-semibold leading-snug">যাদুল মুসলিমে স্বাগতম</p>
          <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">অ্যাকাউন্ট খুললে প্রশ্ন পাঠানো, মন্তব্য করা আর উত্তর এলে ইমেইলে জানতে পারবেন।</p>
          <div className="mt-3 grid gap-2">
            <Link href="/signup" className="rounded-full bg-primary py-1.5 text-center text-sm font-semibold text-white hover:bg-primary/90">অ্যাকাউন্ট খুলুন</Link>
            <Link href="/login" className="rounded-full border border-primary py-1.5 text-center text-sm font-semibold text-primary hover:bg-secondary">লগইন</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="surface overflow-hidden">
      <div className="cover-band h-14" aria-hidden />
      <div className="-mt-9 px-4 pb-4">
        <Link href="/account" className="inline-block rounded-full ring-4 ring-card">
          <Avatar viewer={viewer} size={64} />
        </Link>
        <Link href="/account" className="mt-2 block font-semibold leading-snug hover:underline">{viewer.name}</Link>
        <p className="truncate text-[13px] text-muted-foreground">
          {viewer.role && viewer.role !== "member" ? ROLE_LABEL_BN[viewer.role] : viewer.email}
        </p>
      </div>
      <div className="border-t text-[13px]">
        <Link href="/account" className="flex justify-between px-4 py-2.5 hover:bg-muted">
          <span className="text-muted-foreground">আমার প্রশ্ন ও মন্তব্য</span>
          <span className="font-semibold text-primary">দেখুন</span>
        </Link>
      </div>
    </div>
  );
}
