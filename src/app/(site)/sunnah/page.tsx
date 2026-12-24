import type { Metadata } from "next";
import { GuideIndex } from "@/components/guide/guide-views";
import { SUNNAH_GUIDE } from "@/data/sunnah-guide";

export const metadata: Metadata = {
  title: "দৈনন্দিন সুন্নাহ – রাসূলুল্লাহ ﷺ-এর আদর্শ",
  description: "ঘুম, খাওয়া, পোশাক, মসজিদ, সালাম, পরিবার, সফর ও রোযার সুন্নাত – প্রতিটি সহীহ হাদীসের সূত্রসহ, দু'আসহ।",
  alternates: { canonical: "/sunnah" },
};

export default function SunnahPage() {
  return <GuideIndex guide={SUNNAH_GUIDE} />;
}
