import Link from "next/link";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/** The one logo (vector, traced from the approved artwork), always with the tagline. */
export function Logo({ className, size = "header", onDark = false }: { className?: string; size?: "header" | "large"; onDark?: boolean }) {
  return (
    <Link href="/" className={cn("flex shrink-0 items-center", className)} aria-label={`${siteConfig.nameBn} – হোম`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={onDark ? "/brand/logo-white.svg" : "/brand/logo.svg"}
        alt={`${siteConfig.nameBn} – ${siteConfig.tagline}`}
        width={1074}
        height={497}
        className={cn("w-auto", size === "large" ? "h-14 sm:h-16" : "h-11 sm:h-12 lg:h-14")}
      />
    </Link>
  );
}
