"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, LayoutDashboard, LogOut, Settings } from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { roleAtLeast, ROLE_LABEL_BN } from "@/lib/storage/categories";
import { Avatar, useViewer } from "./viewer";

export function UserMenu() {
  const viewer = useViewer();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (viewer.status === "loading") return <span className="hidden h-full w-[76px] lg:block" aria-hidden />;

  if (viewer.status === "anonymous") {
    return (
      <div className="flex items-center gap-1.5">
        <Link href="/signup" className="hidden whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground sm:inline-flex">
          যোগ দিন
        </Link>
        <Link href="/login" className="inline-flex whitespace-nowrap rounded-full border border-primary px-4 py-1.5 text-sm font-semibold text-primary hover:bg-secondary">
          লগইন
        </Link>
      </div>
    );
  }

  const staff = roleAtLeast(viewer.role, "editor");
  return (
    <div ref={ref} className="relative h-full">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="অ্যাকাউন্ট মেনু"
        className={`flex h-full w-[76px] flex-col items-center justify-center gap-0.5 text-[12px] leading-none ${open ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
      >
        <Avatar viewer={viewer} size={24} />
        <span className="inline-flex items-center">আমি <ChevronDown className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden /></span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-1 w-72 overflow-hidden rounded-lg border bg-card text-foreground shadow-[0_2px_12px_rgba(0,0,0,0.12)]">
          <div className="flex items-center gap-3 px-4 pb-3 pt-4">
            <Avatar viewer={viewer} size={52} />
            <div className="min-w-0">
              <p className="truncate font-semibold">{viewer.name}</p>
              <p className="truncate text-xs text-muted-foreground">{viewer.email}</p>
              {viewer.role && viewer.role !== "member" && (
                <p className="mt-0.5 text-xs font-semibold text-accent">{ROLE_LABEL_BN[viewer.role]}</p>
              )}
            </div>
          </div>
          <div className="px-4 pb-3">
            <Link role="menuitem" href="/account" className="block rounded-full border border-primary py-1 text-center text-sm font-semibold text-primary hover:bg-secondary">
              প্রোফাইল দেখুন
            </Link>
          </div>
          <div className="border-t p-1.5 text-sm">
            <Link role="menuitem" href="/account/password" className="flex items-center gap-2.5 rounded-md px-3 py-2 hover:bg-muted">
              <Settings className="size-4 text-muted-foreground" /> পাসওয়ার্ড পরিবর্তন
            </Link>
            {staff && (
              <Link role="menuitem" href="/admin" className="flex items-center gap-2.5 rounded-md px-3 py-2 hover:bg-muted">
                <LayoutDashboard className="size-4 text-muted-foreground" /> অ্যাডমিন প্যানেল
              </Link>
            )}
            <form action={signOut}>
              <button role="menuitem" type="submit" className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-muted-foreground hover:bg-muted hover:text-foreground">
                <LogOut className="size-4" /> লগআউট
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
