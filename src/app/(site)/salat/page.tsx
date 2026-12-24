import type { Metadata } from "next";
import { GuideIndex } from "@/components/guide/guide-views";
import { SALAT_GUIDE } from "@/data/salat-guide";

export const metadata: Metadata = {
  title: "নামাজ শিক্ষা – ওযু থেকে সালাম পর্যন্ত",
  description: "ওযু, গোসল, তায়াম্মুম, নামাজের শর্ত, ওয়াজিব, ধাপে ধাপে নামাজের নিয়ম, বিতর, সিজদায়ে সাহু, জুমা, ঈদ ও জানাযা – দু'আ ও হাদীসের সূত্রসহ।",
  alternates: { canonical: "/salat" },
};

export default function SalatPage() {
  return <GuideIndex guide={SALAT_GUIDE} />;
}
