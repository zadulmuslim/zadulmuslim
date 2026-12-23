import Link from "next/link";
import { PenLine } from "lucide-react";
import { Logo } from "./logo";
import { PrimaryNav, BottomTabs } from "./primary-nav";
import { MegaMenu } from "./mega-menu";
import { MobileNav } from "./mobile-nav";
import { HeaderSearch } from "./header-search";
import { UserMenu } from "./user-menu";

/**
 * Desktop: logo + search on the left, icon destinations on the right.
 * Phones: profile (opens the drawer) · search · ask, with a tab bar at the bottom.
 */
export function SiteHeader() {
  return (
    <>
      <header className="sticky top-0 z-30 border-b bg-card print:static">
        {/* "আরও" panel is positioned against this header (full width). */}
        <div className="mx-auto flex h-[var(--nav-h)] max-w-6xl items-center gap-2 px-3 sm:px-4">
          <div className="lg:hidden">
            <MobileNav />
          </div>
          <Logo className="hidden lg:flex" wordmark="lg" />
          <div className="min-w-0 flex-1 lg:flex-none">
            <HeaderSearch />
          </div>
          <div className="ml-auto hidden h-full items-center lg:flex">
            <PrimaryNav />
            <MegaMenu />
            <span className="mx-1 h-8 w-px bg-border" aria-hidden />
            <UserMenu />
          </div>
          <Link href="/ask" aria-label="প্রশ্ন করুন" className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden">
            <PenLine className="size-5" />
          </Link>
        </div>
      </header>
      <BottomTabs />
    </>
  );
}
