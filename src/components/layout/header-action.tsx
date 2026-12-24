"use client";
import Link from "next/link";
import { useViewer } from "./viewer";
import { UserMenu } from "./user-menu";

/** Phones, right end of the top bar: "লগইন" for guests, the profile menu for signed-in readers. */
export function HeaderAction() {
  const viewer = useViewer();
  if (viewer.status === "loading") return <span className="h-9 w-9 shrink-0 lg:hidden" aria-hidden />;
  if (viewer.status === "anonymous") {
    return (
      <Link href="/login" className="inline-flex h-9 shrink-0 items-center rounded-full border border-primary px-4 text-sm font-semibold text-primary hover:bg-secondary lg:hidden">
        লগইন
      </Link>
    );
  }
  return (
    <div className="lg:hidden">
      <UserMenu compact />
    </div>
  );
}
