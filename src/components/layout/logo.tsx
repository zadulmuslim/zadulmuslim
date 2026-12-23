import Link from "next/link";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/**
 * Horizontal logo (vector, from the approved artwork): dome and minaret on the left,
 * "যাদুল মুসলিম" on one line and the tagline centred under both words.
 * In the header, phones get the compact version without the tagline.
 */
export function Logo({ className, tagline = false, onDark = false }: { className?: string; tagline?: boolean; onDark?: boolean; wordmark?: string }) {
  const full = onDark ? "/brand/logo-white.svg" : "/brand/logo.svg";
  const compact = onDark ? "/brand/logo-compact-white.svg" : "/brand/logo-compact.svg";
  return (
    <Link href="/" className={cn("flex shrink-0 items-center", className)} aria-label={`${siteConfig.nameBn} – হোম`}>
      {tagline ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={full} alt={siteConfig.nameBn} width={1630} height={378} className="h-20 w-auto sm:h-24" />
      ) : (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={compact} alt={siteConfig.nameBn} width={1539} height={283} className="h-7 w-auto min-[400px]:h-8 sm:h-10 lg:hidden" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={full} alt="" aria-hidden width={1630} height={378} className="hidden h-[52px] w-auto lg:block" />
        </>
      )}
    </Link>
  );
}
