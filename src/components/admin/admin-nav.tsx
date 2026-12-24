"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookMarked, FileText, Flag, History, Images, Inbox, LayoutDashboard, MessageCircleQuestion, MessagesSquare, PlayCircle, Tags, Users } from "lucide-react";
import { cn, toBnDigits } from "@/lib/utils";

type Item = { href: string; label: string; icon: typeof LayoutDashboard; exact?: boolean; adminOnly?: boolean; badge?: "pending" | "messages" | "reports" | "comments" };
const GROUPS: { title?: string; items: Item[] }[] = [
  { items: [{ href: "/admin", label: "ড্যাশবোর্ড", icon: LayoutDashboard, exact: true }] },
  { title: "কনটেন্ট", items: [
    { href: "/admin/questions", label: "প্রশ্নোত্তর", icon: MessageCircleQuestion, badge: "pending" },
    { href: "/admin/articles", label: "প্রবন্ধ", icon: FileText },
    { href: "/admin/lectures", label: "অডিও-ভিডিও", icon: PlayCircle },
    { href: "/admin/books", label: "লাইব্রেরি", icon: BookMarked },
    { href: "/admin/media", label: "মিডিয়া", icon: Images },
    { href: "/admin/categories", label: "বিষয়", icon: Tags },
  ] },
  { title: "পাঠক ও যোগাযোগ", items: [
    { href: "/admin/comments", label: "মন্তব্য", icon: MessagesSquare, badge: "comments" },
    { href: "/admin/messages", label: "বার্তা", icon: Inbox, badge: "messages" },
    { href: "/admin/reports", label: "রিপোর্ট", icon: Flag, badge: "reports" },
  ] },
  { title: "প্রশাসন", items: [
    { href: "/admin/users", label: "ব্যবহারকারী", icon: Users, adminOnly: true },
    { href: "/admin/activity", label: "কার্যকলাপ", icon: History, adminOnly: true },
  ] },
];

export function AdminNav({ isAdmin, pendingCount, newMessages = 0, newReports = 0, reportedComments = 0, vertical = false }: { isAdmin: boolean; pendingCount: number; newMessages?: number; newReports?: number; reportedComments?: number; vertical?: boolean }) {
  const pathname = usePathname();
  const counts = { pending: pendingCount, messages: newMessages, reports: newReports, comments: reportedComments };
  return (
    <div className={cn("space-y-4", vertical && "pb-4")}>
      {GROUPS.map((g, gi) => {
        const items = g.items.filter((i) => !i.adminOnly || isAdmin);
        if (!items.length) return null;
        return (
          <div key={gi}>
            {g.title && <p className="mb-1 px-3 text-[11.5px] font-semibold uppercase tracking-wide text-[#8494a0]">{g.title}</p>}
            <ul className="flex flex-col gap-0.5">
              {items.map(({ href, label, icon: Icon, exact, badge }) => {
                const active = exact ? pathname === href : pathname.startsWith(href);
                const n = badge ? counts[badge] : 0;
                return (
                  <li key={href}>
                    <Link href={href} aria-current={active ? "page" : undefined} className={cn("flex h-10 items-center gap-3 rounded-lg px-3 text-[14.5px] transition-colors", active ? "bg-[#e7f3fa] font-semibold text-primary" : "text-[#33434e] hover:bg-[#f1f4f6]")}>
                      <Icon className="size-[18px] shrink-0" strokeWidth={active ? 2.2 : 1.8} aria-hidden />
                      <span className="flex-1">{label}</span>
                      {n > 0 && <span className={cn("rounded-full px-2 text-[11.5px] font-semibold leading-5 text-white", badge === "reports" || badge === "comments" ? "bg-[#c0392b]" : "bg-primary")}>{toBnDigits(n)}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
