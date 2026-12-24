import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { ViewerProvider } from "@/components/layout/viewer";
import { NotFoundBody } from "@/components/layout/not-found-body";

export const metadata: Metadata = { title: "পৃষ্ঠাটি পাওয়া যায়নি", robots: { index: false } };

/** 404 for addresses outside the site layout: brings its own header and footer. */
export default function NotFound() {
  return (
    <ViewerProvider>
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main id="main" className="flex-1"><NotFoundBody /></main>
        <SiteFooter />
      </div>
    </ViewerProvider>
  );
}
