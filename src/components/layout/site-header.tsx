import { Logo } from "./logo";
import { PrimaryNav, BottomTabs } from "./primary-nav";
import { MegaMenu } from "./mega-menu";
import { MobileNav } from "./mobile-nav";
import { HeaderSearch } from "./header-search";
import { UserMenu } from "./user-menu";
import { HeaderAction } from "./header-action";

/**
 * Desktop: logo + search on the left, icon destinations on the right.
 * Phones: menu/profile, search, and login (guests) or ask (signed in), with a tab bar at the bottom.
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
          <HeaderAction />
        </div>
      </header>
      <BottomTabs />
    </>
  );
}
