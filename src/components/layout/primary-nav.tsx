"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { iconFor, isActive, PRIMARY_NAV } from "./nav-icons";
import { cn } from "@/lib/utils";

/** Desktop top-bar destinations: icon over label, dark underline on the current one. */
export function PrimaryNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="প্রধান মেনু" className="hidden h-full lg:block">
      <ul className="flex h-full">
        {PRIMARY_NAV.map((item) => {
          const Icon = iconFor(item.href);
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href} className="h-full">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-full w-[76px] flex-col items-center justify-center gap-0.5 text-[12px] leading-none transition-colors",
                  active ? "text-foreground after:absolute after:inset-x-1 after:bottom-0 after:h-0.5 after:bg-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-[22px]" strokeWidth={active ? 2.2 : 1.8} aria-hidden />
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Phone tab bar: the same five destinations, fixed to the bottom edge. */
export function BottomTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="প্রধান মেনু" className="fixed inset-x-0 bottom-0 z-20 border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden">
      <ul className="grid h-[3.75rem] grid-cols-5">
        {PRIMARY_NAV.map((item) => {
          const Icon = iconFor(item.href);
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-full flex-col items-center justify-center gap-1 text-[11px] leading-none",
                  active ? "font-semibold text-foreground before:absolute before:inset-x-5 before:top-0 before:h-0.5 before:bg-foreground" : "text-muted-foreground",
                )}
              >
                <Icon className="size-[22px]" strokeWidth={active ? 2.2 : 1.8} aria-hidden />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
