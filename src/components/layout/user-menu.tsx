"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookmarkCheck, SlidersHorizontal, ChevronDown, GraduationCap, Heart, LayoutDashboard, LogOut, MessageCircleQuestion, PenLine, Settings, Trophy, Type, UserRoundPen } from "lucide-react";
import { openReadingSettings } from "@/components/reading/reading-prefs";
import { ConfirmSignOut } from "@/components/account/confirm-sign-out";
import { roleAtLeast, ROLE_LABEL_BN } from "@/lib/storage/categories";
import { Avatar, useViewer } from "./viewer";

/** Account menu. `compact`: phones, a round avatar at the right end of the top bar. */
export function UserMenu({ compact = false }: { compact?: boolean }) {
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

  if (viewer.status === "loading") return compact ? <span className="size-9 shrink-0" aria-hidden /> : <span className="hidden h-full w-[76px] lg:block" aria-hidden />;
  if (compact && viewer.status === "anonymous") return null;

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
    <div ref={ref} className={compact ? "relative" : "relative h-full"}>
      {compact ? (
        <button type="button" onClick={() => setOpen((v) => !v)} aria-haspopup="menu" aria-expanded={open} aria-label="অ্যাকাউন্ট মেনু" className="grid size-9 shrink-0 place-items-center rounded-full ring-primary/30 hover:ring-2">
          <Avatar viewer={viewer} size={32} />
        </button>
      ) : (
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
      )}
      {open && (
        <div role="menu" className={`${compact ? "fixed right-2 top-[calc(var(--nav-h)+6px)] w-[min(18rem,calc(100vw-16px))]" : "absolute right-0 top-full mt-1 w-72"} z-50 max-h-[calc(100dvh-var(--nav-h)-16px)] overflow-y-auto overscroll-contain rounded-lg border bg-card text-foreground shadow-[0_2px_12px_rgba(0,0,0,0.12)]`}>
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
            <p className="px-3 pb-0.5 pt-1.5 text-[12px] font-semibold text-muted-foreground">আমার</p>
            {[
              { href: "/account/bookmarks", label: "আমার সংগ্রহ", hint: "বুকমার্ক করা আয়াত ও হাদীস", icon: BookmarkCheck },
              { href: "/account/settings", label: "কাস্টমাইজেশন", hint: "ফন্ট, কণ্ঠ ও পড়ার সেটিং", icon: SlidersHorizontal },
              { href: "/account/bookmarks#progress", label: "শিক্ষার অগ্রগতি", hint: "নামাজ শিক্ষা, সুন্নাহ, হজ্জ", icon: GraduationCap },
              { href: "/names?tab=fav", label: "প্রিয় নাম", hint: "পছন্দের ইসলামিক নাম", icon: Heart },
              { href: "/account#activity", label: "আমার প্রশ্ন ও মন্তব্য", hint: "উত্তরের অবস্থা দেখুন", icon: MessageCircleQuestion },
            ].map((i) => (
              <Link key={i.href} role="menuitem" href={i.href} className="flex items-center gap-2.5 rounded-md px-3 py-2 hover:bg-muted">
                <i.icon className="size-4 shrink-0 text-primary" />
                <span className="min-w-0"><span className="block font-medium">{i.label}</span><span className="block text-[12px] text-muted-foreground">{i.hint}</span></span>
              </Link>
            ))}
          </div>
          <div className="border-t p-1.5 text-sm">
            <Link role="menuitem" href="/ask" className="flex items-center gap-2.5 rounded-md px-3 py-2 hover:bg-muted"><PenLine className="size-4 text-muted-foreground" /> প্রশ্ন করুন</Link>
            <Link role="menuitem" href="/quiz" className="flex items-center gap-2.5 rounded-md px-3 py-2 hover:bg-muted"><Trophy className="size-4 text-muted-foreground" /> কুইজ খেলুন</Link>
            <button role="menuitem" type="button" onClick={() => { setOpen(false); openReadingSettings(); }} className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left hover:bg-muted"><Type className="size-4 text-muted-foreground" /> পড়ার সেটিং</button>
            <Link role="menuitem" href="/account" className="flex items-center gap-2.5 rounded-md px-3 py-2 hover:bg-muted"><UserRoundPen className="size-4 text-muted-foreground" /> প্রোফাইল সম্পাদনা</Link>
            <Link role="menuitem" href="/account/password" className="flex items-center gap-2.5 rounded-md px-3 py-2 hover:bg-muted">
              <Settings className="size-4 text-muted-foreground" /> পাসওয়ার্ড পরিবর্তন
            </Link>
            {staff && (
              <Link role="menuitem" href="/admin" className="flex items-center gap-2.5 rounded-md px-3 py-2 hover:bg-muted">
                <LayoutDashboard className="size-4 text-muted-foreground" /> অ্যাডমিন প্যানেল
              </Link>
            )}
          </div>
          <div className="border-t p-1.5 text-sm">
            <ConfirmSignOut>
              <button role="menuitem" type="submit" className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-[#a1352b] hover:bg-[#fdf1ef]">
                <LogOut className="size-4" /> লগআউট
              </button>
            </ConfirmSignOut>
          </div>
        </div>
      )}
    </div>
  );
}
