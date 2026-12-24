import type { Metadata } from "next";
import { NotFoundBody } from "@/components/layout/not-found-body";

export const metadata: Metadata = { title: "পৃষ্ঠাটি পাওয়া যায়নি", robots: { index: false } };

/** 404 inside the site: the site layout already gives the header and footer, so only the content. */
export default function SiteNotFound() {
  return <NotFoundBody />;
}
