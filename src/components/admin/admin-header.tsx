"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, BookMarked, ChevronDown, ExternalLink, FileText, Flag, Inbox, KeyRound, LogOut, Menu, MessageCircleQuestion, MessagesSquare, PlayCircle, Plus, UserRound, X } from "lucide-react";
import { ConfirmSignOut } from "@/components/account/confirm-sign-out";
import { siteConfig } from "@/config/site";
import { toBnDigits } from "@/lib/utils";
import { AdminNav } from "./admin-nav";

export interface AdminViewer {
  name: string;
  email: string | null;
  roleLabel: string;
  avatarUrl: string | null;
}

function AdminAvatar({ viewer, size = 36 }: { viewer: AdminViewer; size?: number }) {
  return viewer.avatarUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={viewer.avatarUrl} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover ring-1 ring-black/10" style={{ width: size, height: size }} />
  ) : (
    <span className="grid shrink-0 place-items-center rounded-full bg-primary font-semibold text-white" style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden>
      {viewer.name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

/** Closes a popover on outside click / Escape. */
function useDismiss<T extends HTMLElement>(open: boolean, close: () => void) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => ref.current && !ref.current.contains(e.target as Node) && close();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);
  return ref;
}

const menuItem = "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[14px] hover:bg-[#f1f4f6]";

/** Top bar of the admin panel: drawer menu on mobile, quick actions, notifications and account menu. */
export function AdminHeader({ viewer, isAdmin, pendingCount, newMessages = 0, newReports = 0, reportedComments = 0 }: { viewer: AdminViewer; isAdmin: boolean; pendingCount: number; newMessages?: number; newReports?: number; reportedComments?: number }) {
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useDismiss<HTMLDivElement>(bellOpen, () => setBellOpen(false));
  const attention = [
    { href: "/admin/questions?status=pending", label: "অপেক্ষমাণ প্রশ্ন", hint: "উত্তরের অপেক্ষায়", n: pendingCount, icon: MessageCircleQuestion },
    { href: "/admin/reports", label: "নতুন রিপোর্ট", hint: "পাঠকের জানানো ভুল", n: newReports, icon: Flag },
    { href: "/admin/comments?f=reported", label: "রিপোর্ট হওয়া মন্তব্য", hint: "যাচাই প্রয়োজন", n: reportedComments, icon: MessagesSquare },
    { href: "/admin/messages?f=new", label: "নতুন বার্তা", hint: "যোগাযোগ পাতা থেকে", n: newMessages, icon: Inbox },
  ];
  const totalAttention = attention.reduce((a, b) => a + b.n, 0);
  const newRef = useDismiss<HTMLDivElement>(newOpen, () => setNewOpen(false));
  const userRef = useDismiss<HTMLDivElement>(userOpen, () => setUserOpen(false));

  useEffect(() => {
    setDrawer(false);
    setNewOpen(false);
    setUserOpen(false);
    setBellOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawer) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [drawer]);

  const iconBtn = "relative grid size-10 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#dfe6eb] bg-white">
        <div className="flex h-14 items-center gap-1.5 px-2 sm:px-3 md:px-8">
          <button type="button" className={`${iconBtn} lg:hidden`} onClick={() => setDrawer(true)} aria-label="মেনু খুলুন" aria-expanded={drawer} aria-controls="admin-drawer">
            <Menu className="size-5" />
          </button>
          <Link href="/admin" className="flex min-w-0 items-center gap-2 lg:hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}<img src="/brand/app-icon.svg" alt="" width={28} height={28} className="size-7 shrink-0 rounded-md" />
            <span className="truncate text-[15px] font-bold text-[#0d3550]">অ্যাডমিন</span>
          </Link>
          <p className="hidden text-sm text-muted-foreground lg:block">আসসালামু আলাইকুম, <span className="font-semibold text-foreground">{viewer.name}</span></p>

          <div className="ml-auto flex items-center gap-1">
            <div ref={newRef} className="relative">
              <button type="button" onClick={() => setNewOpen((o) => !o)} aria-expanded={newOpen} aria-haspopup="menu" aria-label="নতুন তৈরি করুন"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary pl-2.5 pr-2.5 text-[14px] font-semibold text-white hover:bg-[#094e72] sm:pl-3.5 sm:pr-3">
                <Plus className="size-[18px]" /><span className="hidden sm:inline">নতুন</span><ChevronDown className="hidden size-3.5 sm:block" />
              </button>
              {newOpen && (
                <div role="menu" className="absolute right-0 top-11 w-64 overflow-hidden rounded-xl border bg-white p-1.5 shadow-[0_6px_24px_rgba(13,53,80,0.14)]">
                  <p className="px-3 pb-1 pt-1.5 text-[11.5px] font-semibold text-[#8494a0]">নতুন তৈরি করুন</p>
                  {[
                    { href: "/admin/questions/new", label: "প্রশ্নোত্তর", hint: "প্রশ্ন ও উত্তর প্রকাশ", icon: MessageCircleQuestion },
                    { href: "/admin/articles/new", label: "প্রবন্ধ", hint: "লেখা, ছবি ও সূত্রসহ", icon: FileText },
                    { href: "/admin/lectures/new", label: "অডিও-ভিডিও", hint: "YouTube বা ফাইল", icon: PlayCircle },
                    { href: "/admin/books/new", label: "বই", hint: "প্রচ্ছদ ও PDF", icon: BookMarked },
                  ].map(({ href, label, hint, icon: Icon }) => (
                    <Link key={href} role="menuitem" href={href} className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-[#f1f4f6]">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#e7f3fa] text-primary"><Icon className="size-[18px]" /></span>
                      <span><span className="block text-[14px] font-semibold text-[#0d3550]">{label}</span><span className="block text-[12px] text-muted-foreground">{hint}</span></span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div ref={bellRef} className="relative">
              <button type="button" onClick={() => setBellOpen((o) => !o)} aria-expanded={bellOpen} aria-haspopup="menu" className={iconBtn} aria-label={`মনোযোগ প্রয়োজন: ${toBnDigits(totalAttention)}টি`} title="মনোযোগ প্রয়োজন">
                <Bell className="size-5" />
                {totalAttention > 0 && <span className="absolute right-1 top-1 grid min-w-[18px] place-items-center rounded-full bg-[#c0392b] px-1 text-[10px] font-bold leading-[18px] text-white ring-2 ring-white">{totalAttention > 99 ? "৯৯+" : toBnDigits(totalAttention)}</span>}
              </button>
              {bellOpen && (
                <div role="menu" className="absolute right-0 top-11 w-72 overflow-hidden rounded-xl border bg-white shadow-[0_6px_24px_rgba(13,53,80,0.14)]">
                  <p className="border-b px-4 py-2.5 text-[14px] font-bold text-[#0d3550]">মনোযোগ প্রয়োজন</p>
                  <div className="p-1.5">
                    {attention.map(({ href, label, hint, n, icon: Icon }) => (
                      <Link key={href} role="menuitem" href={href} className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-[#f1f4f6]">
                        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#f1f4f6] text-[#33434e]"><Icon className="size-[18px]" /></span>
                        <span className="min-w-0 flex-1"><span className="block text-[14px] font-semibold text-[#0d3550]">{label}</span><span className="block text-[12px] text-muted-foreground">{hint}</span></span>
                        <span className={n ? "rounded-full bg-[#c0392b] px-2 text-[12px] font-semibold leading-5 text-white" : "text-[12px] text-muted-foreground"}>{n ? toBnDigits(n) : "নেই"}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div ref={userRef} className="relative">
              <button type="button" onClick={() => setUserOpen((o) => !o)} aria-expanded={userOpen} aria-haspopup="menu" aria-label="অ্যাকাউন্ট মেনু" className="flex items-center gap-2 rounded-full p-0.5 hover:bg-muted md:pr-2">
                <AdminAvatar viewer={viewer} size={34} />
                <span className="hidden text-left leading-tight md:block">
                  <span className="block max-w-[140px] truncate text-sm font-semibold">{viewer.name}</span>
                  <span className="block text-[11px] text-muted-foreground">{viewer.roleLabel}</span>
                </span>
                <ChevronDown className="hidden size-3.5 text-muted-foreground md:block" />
              </button>
              {userOpen && (
                <div role="menu" className="absolute right-0 top-11 w-72 overflow-hidden rounded-xl border bg-white shadow-[0_6px_24px_rgba(13,53,80,0.14)]">
                  <div className="flex items-center gap-3 border-b bg-[#f7f9fb] px-4 py-3.5">
                    <AdminAvatar viewer={viewer} size={44} />
                    <div className="min-w-0">
                      <p className="truncate text-[14.5px] font-bold text-[#0d3550]">{viewer.name}</p>
                      <p className="truncate text-[12.5px] text-muted-foreground">{viewer.email}</p>
                      <p className="mt-1 inline-block rounded-full bg-[#fbf3e2] px-2 text-[11px] font-semibold text-[#7a520f]">{viewer.roleLabel}</p>
                    </div>
                  </div>
                  <div className="p-1.5">
                    <Link role="menuitem" href="/account" className={menuItem}><UserRound className="size-4 text-muted-foreground" />আমার প্রোফাইল</Link>
                    <Link role="menuitem" href="/account/password" className={menuItem}><KeyRound className="size-4 text-muted-foreground" />পাসওয়ার্ড পরিবর্তন</Link>
                    <Link role="menuitem" href="/" className={menuItem}><ExternalLink className="size-4 text-muted-foreground" />সাইট দেখুন</Link>
                  </div>
                  <div className="border-t p-1.5">
                    <ConfirmSignOut>
                      <button role="menuitem" type="submit" className={`${menuItem} text-destructive`}><LogOut className="size-4" />লগআউট</button>
                    </ConfirmSignOut>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      <div className={`fixed inset-0 z-50 lg:hidden ${drawer ? "" : "pointer-events-none"}`} aria-hidden={!drawer}>
        <div className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${drawer ? "opacity-100" : "opacity-0"}`} onClick={() => setDrawer(false)} />
        <aside
          id="admin-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="অ্যাডমিন মেনু"
          className={`absolute inset-y-0 left-0 flex w-[84%] max-w-[320px] flex-col bg-white shadow-[4px_0_24px_rgba(0,0,0,0.12)] transition-[transform,visibility] duration-300 motion-reduce:transition-none ${drawer ? "visible translate-x-0" : "invisible -translate-x-full"}`}
        >
          <div className="flex h-14 items-center justify-between border-b px-4">
            <Link href="/admin" className="flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}<img src="/brand/app-icon.svg" alt="" width={32} height={32} className="size-8" />
              <span className="leading-tight">
                <span className="block text-[15px] font-bold">{siteConfig.nameBn}</span>
                <span className="block text-[11.5px] text-muted-foreground">অ্যাডমিন প্যানেল</span>
              </span>
            </Link>
            <button type="button" onClick={() => setDrawer(false)} className="grid size-10 place-items-center rounded-full hover:bg-muted" aria-label="মেনু বন্ধ করুন">
              <X className="size-5" />
            </button>
          </div>
          <nav aria-label="অ্যাডমিন মেনু" className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
            <AdminNav isAdmin={isAdmin} pendingCount={pendingCount} newMessages={newMessages} newReports={newReports} reportedComments={reportedComments} vertical />
          </nav>
          <div className="border-t p-3">
            <div className="flex items-center gap-3 rounded-xl bg-[#f7f9fb] p-2.5">
              <AdminAvatar viewer={viewer} size={38} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{viewer.name}</p>
                <p className="text-xs text-muted-foreground">{viewer.roleLabel}</p>
              </div>
              <Link href="/" className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-white hover:text-primary" aria-label="সাইট দেখুন" title="সাইট দেখুন"><ExternalLink className="size-[18px]" /></Link>
              <ConfirmSignOut>
                <button type="submit" className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-white hover:text-destructive" aria-label="লগআউট" title="লগআউট"><LogOut className="size-[18px]" /></button>
              </ConfirmSignOut>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
