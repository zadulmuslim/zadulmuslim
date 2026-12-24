"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookPlus, FilePlus2, FolderTree, ImagePlus, MessageCircleQuestion, MessageSquarePlus, Plus, Video } from "lucide-react";
import { roleAtLeast, type UserRole } from "@/lib/storage/categories";
import { useViewer } from "./viewer";
import { cn } from "@/lib/utils";

/** Everything a signed-in user may create, by the lowest role allowed (matches the admin guards). */
const ITEMS: { href: string; label: string; hint: string; icon: typeof Plus; min: UserRole | "member" }[] = [
  { href: "/ask", label: "প্রশ্ন করুন", hint: "আলেমগণের কাছে মাসআলা জানতে চান", icon: MessageCircleQuestion, min: "member" },
  { href: "/admin/questions/new", label: "নতুন প্রশ্নোত্তর", hint: "উত্তরসহ মাসআলা প্রকাশ", icon: MessageSquarePlus, min: "editor" },
  { href: "/admin/articles/new", label: "নতুন প্রবন্ধ", hint: "প্রবন্ধ, সীরাত বা জীবনী অধ্যায়", icon: FilePlus2, min: "editor" },
  { href: "/admin/lectures/new", label: "নতুন অডিও-ভিডিও", hint: "বয়ান, দরস বা নাত", icon: Video, min: "editor" },
  { href: "/admin/books/new", label: "নতুন বই", hint: "লাইব্রেরিতে বই যোগ", icon: BookPlus, min: "editor" },
  { href: "/admin/media", label: "মিডিয়া আপলোড", hint: "ছবি, অডিও বা ফাইল", icon: ImagePlus, min: "editor" },
  { href: "/admin/categories", label: "নতুন ক্যাটাগরি", hint: "বিষয়ের তালিকা সাজান", icon: FolderTree, min: "editor" },
];

/** "+" in the top bar: the create actions this user is allowed to use. Signed-in users only. */
export function CreateMenu({ className }: { className?: string }) {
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
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  if (viewer.status !== "signed-in") return null;
  const items = ITEMS.filter((i) => i.min === "member" || roleAtLeast(viewer.role, i.min));

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-haspopup="menu" aria-expanded={open} aria-label="নতুন তৈরি করুন" title="নতুন তৈরি করুন"
        className={cn("grid size-9 shrink-0 place-items-center rounded-full transition-colors", open ? "bg-primary text-white" : "bg-[#e7f3fa] text-primary hover:bg-[#d8ecf7]")}>
        <Plus className={cn("size-5 transition-transform", open && "rotate-45")} strokeWidth={2.4} />
      </button>
      {open && (
        <div role="menu" className="fixed inset-x-2 top-[calc(var(--nav-h)+6px)] z-50 overflow-hidden rounded-xl sm:inset-x-auto sm:right-4 sm:w-80 lg:absolute lg:right-0 lg:top-full lg:mt-2 lg:w-72 border bg-card p-1.5 shadow-[0_2px_12px_rgba(0,0,0,0.12)]">
          <p className="px-3 pb-1 pt-2 text-[13px] font-semibold text-muted-foreground">নতুন তৈরি করুন</p>
          {items.map((i) => (
            <Link key={i.href} role="menuitem" href={i.href} className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-muted">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#e7f3fa] text-primary"><i.icon className="size-[18px]" aria-hidden /></span>
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold text-[#0d3550]">{i.label}</span>
                <span className="block text-[12.5px] text-muted-foreground">{i.hint}</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
