"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Bell, X } from "lucide-react";
import { SectionIcon } from "./nav-icons";
import { cn, toBnDigits } from "@/lib/utils";

type Notice = { kind: "qa" | "article" | "lecture"; title: string; href: string; at: string };
const SEEN = "zm-notice-seen";
const KIND: Record<Notice["kind"], { label: string; section: string }> = {
  qa: { label: "নতুন প্রশ্নোত্তর", section: "/qa" },
  article: { label: "নতুন প্রবন্ধ", section: "/articles" },
  lecture: { label: "নতুন অডিও-ভিডিও", section: "/lectures" },
};

function ago(iso: string) {
  const m = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (m < 60) return `${toBnDigits(m)} মিনিট আগে`;
  const h = Math.round(m / 60);
  if (h < 24) return `${toBnDigits(h)} ঘণ্টা আগে`;
  const d = Math.round(h / 24);
  if (d < 30) return `${toBnDigits(d)} দিন আগে`;
  return new Intl.DateTimeFormat("bn-BD", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka" }).format(new Date(iso));
}

/** Header bell: the latest publications, with a dot until the reader opens it. */
export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notice[] | null>(null);
  const [seen, setSeen] = useState<string | null>("");
  const box = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    try { setSeen(localStorage.getItem(SEEN)); } catch { setSeen(null); }
    fetch("/api/notifications").then((r) => r.json()).then((d: { items: Notice[] }) => setItems(d.items)).catch(() => setItems([]));
  }, []);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const unread = items?.filter((n) => !seen || n.at > seen).length ?? 0;

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next && items?.[0]) {
      try { localStorage.setItem(SEEN, items[0].at); } catch {}
      setTimeout(() => setSeen(items[0]!.at), 1500);
    }
  }

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label={unread ? `নোটিফিকেশন, ${toBnDigits(unread)}টি নতুন` : "নোটিফিকেশন"}
        className="relative grid size-9 place-items-center rounded-full text-foreground/80 hover:bg-muted hover:text-foreground"
      >
        <Bell className="size-[21px]" />
        {unread > 0 && (
          <span className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#d93b30] px-1 text-[10px] font-bold leading-none text-white ring-2 ring-card">
            {unread > 9 ? "৯+" : toBnDigits(unread)}
          </span>
        )}
      </button>
      {open && (
        <div className="fixed inset-x-2 top-[calc(var(--nav-h)+6px)] z-50 overflow-hidden rounded-xl border bg-card shadow-[0_2px_12px_rgba(0,0,0,0.12)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-11 sm:w-[380px]">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <h2 className="text-base font-semibold">নোটিফিকেশন</h2>
            <button type="button" onClick={() => setOpen(false)} aria-label="বন্ধ করুন" className="grid size-8 place-items-center rounded-full hover:bg-muted">
              <X className="size-4" />
            </button>
          </div>
          <ul className="max-h-[min(70vh,460px)] overflow-y-auto">
            {items === null && <li className="px-4 py-8 text-center text-sm text-muted-foreground">লোড হচ্ছে…</li>}
            {items?.length === 0 && <li className="px-4 py-8 text-center text-sm text-muted-foreground">এখনো কোনো নোটিফিকেশন নেই।</li>}
            {items?.map((n) => {
              const fresh = !seen || n.at > seen;
              return (
                <li key={n.href} className="border-b last:border-0">
                  <Link href={n.href} className={cn("flex gap-3 px-4 py-3 hover:bg-secondary", fresh && "bg-secondary/60")}>
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-card ring-1 ring-border">
                      <SectionIcon href={KIND[n.kind].section} className="size-7" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold text-primary">{KIND[n.kind].label}</span>
                      <span className="line-clamp-2 block text-sm leading-snug">{n.title}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{ago(n.at)}</span>
                    </span>
                    {fresh && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-label="নতুন" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
