import Link from "next/link";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/**
 * Gold dome with crescent and star, the Bengali wordmark and (optionally) the tagline.
 * With the tagline, the tagline is set to the wordmark's width, as in the logo artwork.
 */
export function Logo({ className, wordmark = "lg", tagline = false }: { className?: string; wordmark?: "always" | "lg" | "header" | "never"; tagline?: boolean }) {
  return (
    <Link href="/" className={cn("flex shrink-0 items-center", tagline ? "gap-2.5" : "gap-2", className)} aria-label={`${siteConfig.nameBn} – হোম`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-mark.svg" alt="" width={56} height={64} className={cn("w-auto shrink-0", tagline ? "h-[52px]" : "h-8 sm:h-9")} />
      {wordmark !== "never" && (
        <span className={cn("leading-none", wordmark === "lg" && "hidden xl:block", wordmark === "header" && "lg:hidden xl:block")}>
          <span className={cn("block font-bold tracking-tight text-[#0d3550]", tagline ? "text-[29px]" : "text-[18px] sm:text-[20px]")}>{siteConfig.nameBn}</span>
          {tagline && <span className="mt-1.5 block whitespace-nowrap text-[9.9px] font-semibold text-primary">{siteConfig.tagline}</span>}
        </span>
      )}
    </Link>
  );
}
