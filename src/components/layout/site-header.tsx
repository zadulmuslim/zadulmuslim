import { Logo } from "./logo";
import { PrimaryNav, BottomTabs } from "./primary-nav";
import { MegaMenu } from "./mega-menu";
import { MobileNav } from "./mobile-nav";
import { HeaderSearch } from "./header-search";
import { UserMenu } from "./user-menu";
import { HeaderAction } from "./header-action";
import { NotificationBell } from "./notification-bell";
import { CreateMenu } from "./create-menu";

/**
 * Desktop: logo + search on the left, destinations, bell and profile on the right.
 * Phones: menu and logo on the left; create (+), search, bell and login (or the profile) on the right; tab bar at the bottom.
 */
export function SiteHeader() {
  return (
    <>
      <header className="sticky top-0 z-30 border-b bg-card print:static">
        {/* "আরও" panel is positioned against this header (full width). */}
        <div className="mx-auto flex h-[var(--nav-h)] max-w-6xl items-center gap-1 px-2 sm:gap-2 sm:px-4">
          <div className="lg:hidden">
            <MobileNav />
          </div>
          {/* Phones: the logo sits centred between the menu and the search icon. */}
          <div className="flex min-w-0 flex-1 justify-center lg:flex-none lg:justify-start">
            <Logo className="-mt-[5px]" />
          </div>
          <div className="flex items-center gap-0.5 lg:ml-3 lg:mr-auto">
            <CreateMenu className="mr-0.5 lg:hidden" />
            <HeaderSearch />
          </div>
          <div className="hidden h-full items-center lg:flex">
            <PrimaryNav />
            <MegaMenu />
          </div>
          <CreateMenu className="mx-1 hidden lg:block" />
          <NotificationBell />
          <div className="hidden h-full items-center lg:flex">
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
