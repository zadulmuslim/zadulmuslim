import Link from "next/link";
import { Mail, MapPin } from "lucide-react";
import { developer, footerColumns, legalLinks, siteConfig } from "@/config/site";
import { Logo } from "./logo";
import { BackToTop } from "./back-to-top";

/** Quiet light footer: brand, link columns, disclaimer and credits. */
export function SiteFooter() {
  return (
    <footer className="mt-12 border-t bg-card text-sm text-muted-foreground print:hidden">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 pb-8 pt-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="sm:col-span-2 lg:col-span-1">
          <Logo wordmark="always" />
          <p className="mt-3 max-w-sm leading-relaxed">{siteConfig.footerAbout} কুরআন, হাদীস, প্রশ্নোত্তর ও দৈনন্দিন আমলের নির্ভরযোগ্য ঠিকানা।</p>
          <ul className="mt-4 space-y-1.5">
            <li>
              <a href={`mailto:${siteConfig.contact.email}`} className="inline-flex items-center gap-2 hover:text-primary">
                <Mail className="size-4" aria-hidden />
                <span dir="ltr">{siteConfig.contact.email}</span>
              </a>
            </li>
            <li className="flex items-center gap-2"><MapPin className="size-4" aria-hidden />{siteConfig.contact.location}</li>
          </ul>
        </div>

        {footerColumns.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="mb-3 font-semibold text-foreground">{col.title}</h2>
            <ul className="space-y-2">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="hover:text-primary hover:underline">{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="mx-auto max-w-6xl px-4">
        <p className="border-t py-4 text-xs leading-relaxed">
          এখানে প্রকাশিত প্রশ্নোত্তর ও প্রবন্ধ সাধারণ দিকনির্দেশনার জন্য। ব্যক্তিগত বা জটিল বিষয়ে সিদ্ধান্ত নেওয়ার আগে নির্ভরযোগ্য স্থানীয় মুফতি বা আলেমের পরামর্শ নিন।
        </p>
      </div>

      <div className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 py-4 text-xs md:flex-row md:justify-between">
          <p className="text-center md:text-left">
            © {siteConfig.copyrightYear} {siteConfig.nameBn}। সর্বস্বত্ব সংরক্ষিত। Developed by{" "}
            <a href={developer.url} target="_blank" rel="noopener" className="font-semibold text-foreground hover:text-primary hover:underline">
              {developer.name}
            </a>
          </p>
          <nav aria-label="নীতিমালা" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            {legalLinks.map((l) => (
              <Link key={l.label} href={l.href} className="hover:text-primary hover:underline">{l.label}</Link>
            ))}
            <BackToTop />
          </nav>
        </div>
      </div>
    </footer>
  );
}
