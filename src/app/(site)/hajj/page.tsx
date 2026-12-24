import type { Metadata } from "next";
import { GuideIndex } from "@/components/guide/guide-views";
import { HAJJ_GUIDE } from "@/data/hajj-guide";

export const metadata: Metadata = {
  title: "হজ্জ ও উমরা গাইড – ইহরাম থেকে বিদায়ী তাওয়াফ",
  description: "হজ্জের প্রকার, ফরয-ওয়াজিব, ইহরাম, উমরার নিয়ম, ৮–১৩ জিলহজ্জের করণীয়, নারীদের বিধান, মদীনা যিয়ারত ও প্রস্তুতির তালিকা – দু'আ ও হাদীসের সূত্রসহ।",
  alternates: { canonical: "/hajj" },
};

export default function HajjPage() {
  return <GuideIndex guide={HAJJ_GUIDE} />;
}
