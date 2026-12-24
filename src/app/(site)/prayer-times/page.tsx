import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { PrayerTimesTool } from "@/components/tools/prayer-times";
import { DISTRICTS } from "@/data/districts";

export const metadata: Metadata = {
  title: "নামাজের সময়সূচি – বাংলাদেশের ৬৪ জেলা ও বিশ্বের শহর",
  description: "আজকের নামাজের সময়, পরের ওয়াক্তের কাউন্টডাউন, সাহরি-ইফতার, তাহাজ্জুদ-ইশরাক-চাশতের সময়, নিষিদ্ধ সময় ও মাসিক সময়সূচি: বাংলাদেশের ৬৪ জেলা ও বিশ্বের বিভিন্ন শহরের জন্য।",
  alternates: { canonical: "/prayer-times" },
};

export default async function PrayerTimesPage({ searchParams }: { searchParams: Promise<{ district?: string }> }) {
  const { district } = await searchParams;
  const valid = district && DISTRICTS.some((d) => d.slug === district) ? district : undefined;
  return (
    <section className="mx-auto max-w-6xl px-4 py-4 md:py-6">
      <Breadcrumbs items={[{ label: "হোম", href: "/" }, { label: "নামাজের সময়" }]} />
      <h1 className="text-[clamp(24px,5vw,32px)] font-bold text-[#0d3550]">নামাজের সময়সূচি</h1>
      <p className="mb-4 mt-1 text-[15px] text-muted-foreground">আপনার লোকেশন বেছে নিন: আজকের ওয়াক্ত, সাহরি-ইফতার, নফল ও নিষিদ্ধ সময় এবং পুরো মাসের সময়সূচি।</p>
      <PrayerTimesTool initialSlug={valid} />
    </section>
  );
}
