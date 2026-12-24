import Link from "next/link";
import { cn, toBnDigits } from "@/lib/utils";

/** Underlined tab strip (scrolls sideways on phones), each tab a plain link with an optional count. */
export function AdminTabs({ tabs, active, className }: { tabs: { value: string; label: string; href: string; count?: number; alert?: boolean }[]; active: string; className?: string }) {
  return (
    <nav className={cn("-mx-3 mb-4 overflow-x-auto border-b border-[#dfe6eb] px-3 sm:mx-0 sm:px-0", className)} aria-label="ফিল্টার">
      <ul className="flex min-w-max gap-1">
        {tabs.map((t) => {
          const on = t.value === active;
          return (
            <li key={t.value}>
              <Link href={t.href} aria-current={on ? "page" : undefined} className={cn("relative inline-flex h-10 items-center gap-1.5 px-3 text-[14px] font-medium transition-colors", on ? "text-primary after:absolute after:inset-x-2 after:-bottom-px after:h-[2.5px] after:rounded-t after:bg-primary" : "text-muted-foreground hover:text-foreground")}>
                {t.label}
                {t.count !== undefined && t.count > 0 && <span className={cn("rounded-full px-1.5 text-[11px] font-semibold leading-[18px]", t.alert ? "bg-[#c0392b] text-white" : on ? "bg-primary text-white" : "bg-[#e7ecef] text-[#4a5a65]")}>{toBnDigits(t.count)}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Empty list state with an icon, a line of text and an optional action. */
export function EmptyState({ icon: Icon, title, text, action }: { icon: React.ComponentType<{ className?: string }>; title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="surface flex flex-col items-center px-6 py-12 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-[#e7f3fa] text-primary"><Icon className="size-7" /></span>
      <p className="mt-3 text-[15.5px] font-semibold text-[#0d3550]">{title}</p>
      {text && <p className="mt-1 max-w-sm text-[13.5px] text-muted-foreground">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
