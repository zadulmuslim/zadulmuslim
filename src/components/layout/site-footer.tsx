import Link from "next/link";
import { ChevronDown, Mail, MapPin } from "lucide-react";
import { developer, footerColumns, legalLinks, siteConfig } from "@/config/site";
import { Logo } from "./logo";
import { BackToTop } from "./back-to-top";

/**
 * Light footer. Phones: brand, link groups as collapsible rows, a short note and
 * the credits, all compact so the page does not end in a long list.
 * Larger screens: brand column plus open link columns.
 */
export function SiteFooter() {
  return (
    <footer className="mt-10 border-t bg-card text-sm text-muted-foreground print:hidden">
      <div className="mx-auto max-w-6xl px-4 pt-8 md:grid md:grid-cols-[1.4fr_1fr_1fr_1fr] md:gap-8 md:pb-8 md:pt-10">
        {/* Brand */}
        <div>
          <Logo wordmark="always" tagline />
          <p className="mt-3 max-w-sm text-[14px] leading-relaxed">{siteConfig.footerAbout}</p>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] md:flex-col">
            <li>
              <a href={`mailto:${siteConfig.contact.email}`} className="inline-flex items-center gap-1.5 hover:text-primary">
                <Mail className="size-4 shrink-0" aria-hidden />
                <span dir="ltr" className="font-sans">{siteConfig.contact.email}</span>
              </a>
            </li>
            <li className="inline-flex items-center gap-1.5"><MapPin className="size-4 shrink-0" aria-hidden />{siteConfig.contact.location}</li>
          </ul>
        </div>

        {/* Phones: collapsible groups */}
        <div className="mt-6 divide-y border-y md:hidden">
          {footerColumns.map((col) => (
            <details key={col.title} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between py-3.5 text-[15px] font-semibold text-foreground [&::-webkit-details-marker]:hidden">
                {col.title}
                <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5 pb-4 text-[14px]">
                {col.links.map((l) => (
                  <li key={l.label}><Link href={l.href} className="hover:text-primary">{l.label}</Link></li>
                ))}
              </ul>
            </details>
          ))}
        </div>

        {/* Larger screens: open columns */}
        {footerColumns.map((col) => (
          <nav key={col.title} aria-label={col.title} className="hidden md:block">
            <h2 className="mb-3 font-semibold text-foreground">{col.title}</h2>
            <ul className="space-y-2">
              {col.links.map((l) => (
                <li key={l.label}><Link href={l.href} className="hover:text-primary hover:underline">{l.label}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="mx-auto max-w-6xl px-4">
        <p className="py-4 text-xs leading-relaxed md:border-t">
          এখানে প্রকাশিত প্রশ্নোত্তর ও প্রবন্ধ সাধারণ দিকনির্দেশনার জন্য। ব্যক্তিগত বা জটিল বিষয়ে সিদ্ধান্ত নেওয়ার আগে নির্ভরযোগ্য স্থানীয় মুফতি বা আলেমের পরামর্শ নিন।
        </p>
      </div>

      <div className="border-t bg-muted/60">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 py-5 text-center text-xs md:flex-row md:justify-between md:py-4 md:text-left">
          <nav aria-label="নীতিমালা" className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 md:order-2 md:items-center">
            {legalLinks.map((l) => (
              <Link key={l.label} href={l.href} className="hover:text-primary hover:underline">{l.label}</Link>
            ))}
            <span className="hidden md:inline-flex"><BackToTop /></span>
          </nav>
          <div className="md:order-1">
            <p>© {siteConfig.copyrightYear} {siteConfig.nameBn}। সর্বস্বত্ব সংরক্ষিত।</p>
            <p className="mt-1.5">
              Developed by{" "}
              <a href={developer.url} target="_blank" rel="noopener" className="font-semibold text-foreground hover:text-primary hover:underline">
                {developer.name}
              </a>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
