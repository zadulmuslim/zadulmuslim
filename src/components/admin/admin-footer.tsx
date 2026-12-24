import Link from "next/link";
import { developer, siteConfig } from "@/config/site";

/** One quiet line at the end of every admin page. */
export function AdminFooter() {
  return (
    <footer className="mt-12 flex flex-col gap-1 border-t border-[#dfe6eb] pt-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
      <p>© {siteConfig.copyrightYear} {siteConfig.nameBn} অ্যাডমিন · Developed by <a href={developer.url} target="_blank" rel="noopener" className="font-semibold text-primary hover:underline">{developer.name}</a></p>
      <p className="flex gap-4"><Link href="/" className="hover:text-primary">সাইট দেখুন</Link><a href={`mailto:${siteConfig.contact.email}`} className="hover:text-primary">সহায়তা</a></p>
    </footer>
  );
}
