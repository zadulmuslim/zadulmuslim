import {
  BookOpen, BookOpenText, Calculator, Clock, HandHeart, Headphones, Home, Library, MessagesSquare, Moon, Newspaper, ScrollText, Search, UserRound,
  type LucideIcon,
} from "lucide-react";

/** One line-icon per section, so navigation reads as a single system (no emoji). */
export const SECTION_ICON: Record<string, LucideIcon> = {
  "/": Home,
  "/quran": BookOpen,
  "/hadith": ScrollText,
  "/qa": MessagesSquare,
  "/articles": Newspaper,
  "/seerah": Moon,
  "/biography": UserRound,
  "/library": Library,
  "/lectures": Headphones,
  "/dua": HandHeart,
  "/prayer-times": Clock,
  "/zakat": Calculator,
  "/search": Search,
};

export const iconFor = (href: string): LucideIcon => SECTION_ICON[href.split("?")[0]!] ?? BookOpenText;

/** The five destinations shown in the top bar (desktop) and the tab bar (phones). */
export const PRIMARY_NAV = [
  { label: "হোম", href: "/" },
  { label: "কুরআন", href: "/quran" },
  { label: "হাদীস", href: "/hadith" },
  { label: "প্রশ্নোত্তর", href: "/qa" },
  { label: "প্রবন্ধ", href: "/articles" },
] as const;

export const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
