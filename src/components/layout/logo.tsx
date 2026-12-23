import Link from "next/link";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/** Brand mark (mihrab arch, crescent and open book) with the Bengali wordmark and tagline. */
export function Logo({ className, wordmark = "lg", tagline = false }: { className?: string; wordmark?: "always" | "lg" | "header" | "never"; tagline?: boolean; onDark?: boolean; compactOnMobile?: boolean }) {
  return (
    <Link href="/" className={cn("flex shrink-0 items-center gap-2.5", className)} aria-label={`${siteConfig.nameBn} – হোম`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-mark.svg" alt="" width={36} height={36} className="size-8 shrink-0 sm:size-9" />
      {wordmark !== "never" && (
        <span className={cn("leading-none", wordmark === "lg" && "hidden xl:block", wordmark === "header" && "lg:hidden xl:block")}>
          <span className="block text-[17px] font-bold sm:text-[19px] tracking-tight text-[#0d3550]">{siteConfig.nameBn}</span>
          {tagline && <span className="mt-1 block whitespace-nowrap text-[10.5px] text-[#9a6b16]">{siteConfig.tagline}</span>}
        </span>
      )}
    </Link>
  );
}
