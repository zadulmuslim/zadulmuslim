"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookMarked, FileText, Flag, History, Images, Inbox, LayoutDashboard, MessageCircleQuestion, MessagesSquare, PlayCircle, Tags, Users } from "lucide-react";
import { cn, toBnDigits } from "@/lib/utils";

const ITEMS = [
  { href: "/admin", label: "ড্যাশবোর্ড", icon: LayoutDashboard, exact: true },
  { href: "/admin/questions", label: "প্রশ্নোত্তর", icon: MessageCircleQuestion },
  { href: "/admin/articles", label: "প্রবন্ধ", icon: FileText },
  { href: "/admin/lectures", label: "অডিও-ভিডিও", icon: PlayCircle },
  { href: "/admin/books", label: "লাইব্রেরি", icon: BookMarked },
  { href: "/admin/comments", label: "মন্তব্য", icon: MessagesSquare },
  { href: "/admin/messages", label: "বার্তা", icon: Inbox },
  { href: "/admin/reports", label: "রিপোর্ট", icon: Flag },
  { href: "/admin/media", label: "মিডিয়া", icon: Images },
  { href: "/admin/categories", label: "বিষয়", icon: Tags },
  { href: "/admin/users", label: "ব্যবহারকারী", icon: Users, adminOnly: true },
  { href: "/admin/activity", label: "কার্যকলাপ", icon: History, adminOnly: true },
];

export function AdminNav({ isAdmin, pendingCount, newMessages = 0, newReports = 0, vertical = false }: { isAdmin: boolean; pendingCount: number; newMessages?: number; newReports?: number; vertical?: boolean }) {
  const pathname = usePathname();
  return (
    <ul className={cn("flex flex-col gap-0.5", vertical && "pb-4")}>
      {ITEMS.filter((i) => !i.adminOnly || isAdmin).map(({ href, label, icon: Icon, exact }) => {
        const active = exact ? pathname === href : pathname.startsWith(href);
        return (
          <li key={href} className="shrink-0">
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex items-center gap-3 rounded-md px-3 py-2 text-[14.5px] transition-colors",
                active
                  ? "bg-secondary font-semibold text-primary before:absolute before:-left-3 before:inset-y-1.5 before:w-[3px] before:rounded-r before:bg-primary"
                  : "text-foreground/80 hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className="size-[18px] shrink-0" strokeWidth={active ? 2.2 : 1.8} aria-hidden />
              {label}
              {href === "/admin/messages" && newMessages > 0 && (
                <span className="ml-auto rounded-full bg-primary px-2 text-xs font-semibold leading-5 text-white">{toBnDigits(newMessages)}</span>
              )}
              {href === "/admin/reports" && newReports > 0 && (
                <span className="ml-auto rounded-full bg-[#c0392b] px-2 text-xs font-semibold leading-5 text-white">{toBnDigits(newReports)}</span>
              )}
              {href === "/admin/questions" && pendingCount > 0 && (
                <span className="ml-auto rounded-full bg-primary px-2 text-xs font-semibold leading-5 text-white">{toBnDigits(pendingCount)}</span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
