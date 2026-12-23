import Link from "next/link";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/** Monogram tile + wordmark. The wordmark hides where space is tight. */
export function Logo({ className, wordmark = "lg" }: { className?: string; wordmark?: "always" | "lg" | "never"; onDark?: boolean; compactOnMobile?: boolean }) {
  return (
    <Link href="/" className={cn("flex shrink-0 items-center gap-2", className)} aria-label={`${siteConfig.nameBn} — হোম`}>
      <span className="grid size-9 place-items-center rounded-md bg-primary text-[15px] font-bold leading-none text-white" aria-hidden>
        যা
      </span>
      {wordmark !== "never" && (
        <span className={cn("text-lg font-bold tracking-tight text-foreground", wordmark === "lg" && "hidden xl:inline")}>{siteConfig.nameBn}</span>
      )}
    </Link>
  );
}
