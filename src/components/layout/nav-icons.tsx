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

/** Illustrated section icons (public/icons/sections), used in menus and the home grid. */
const SECTION_ART: Record<string, string> = {
  "/quran": "quran", "/hadith": "hadith", "/qa": "qa", "/articles": "articles", "/seerah": "seerah",
  "/biography": "biography", "/library": "library", "/lectures": "lectures", "/dua": "dua",
  "/prayer-times": "prayer-times", "/zakat": "zakat", "/search": "search", "/ask": "ask",
  "/tasbih": "tasbih", "/qibla": "qibla", "/mirath": "mirath", "/salat": "salah", "/sunnah": "sunnah", "/names": "names", "/quiz": "quiz", "/hajj": "hajj", "/quran?tab=topics": "quran",
};

export const sectionArt = (href: string): string | null => {
  const k = SECTION_ART[href.split(/[?#]/)[0]!];
  return k ? `/icons/sections/${k}.svg` : null;
};

/** The illustrated icon for a section, falling back to its line icon. */
export function SectionIcon({ href, className = "size-6" }: { href: string; className?: string }) {
  const src = sectionArt(href);
  if (!src) {
    const I = iconFor(href);
    return <I className={`${className} p-0.5 text-primary`} aria-hidden />;
  }
  // eslint-disable-next-line @next/next/no-img-element
  // Lazy: small decorative icons must not be preloaded ahead of the page text and fonts.
  return <img src={src} alt="" aria-hidden className={`${className} shrink-0`} width={64} height={64} loading="lazy" decoding="async" />;
}
