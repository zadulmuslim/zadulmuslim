import Link from "next/link";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/**
 * The hand-lettered logo (vector, traced from the approved artwork).
 * Header: the stacked lettering without the tagline. Footer and auth pages: the full logo with the tagline.
 */
export function Logo({ className, tagline = false, onDark = false }: { className?: string; tagline?: boolean; onDark?: boolean; wordmark?: string }) {
  const src = onDark ? "/brand/logo-white.svg" : tagline ? "/brand/logo.svg" : "/brand/logo-stacked.svg";
  return (
    <Link href="/" className={cn("flex shrink-0 items-center", className)} aria-label={`${siteConfig.nameBn} – হোম`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={siteConfig.nameBn}
        width={tagline ? 682 : 682}
        height={tagline ? 744 : 676}
        className={cn("w-auto", tagline ? "h-32 sm:h-36" : "h-[52px] sm:h-14")}
      />
    </Link>
  );
}
