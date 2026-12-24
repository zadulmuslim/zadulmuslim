import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { QuizGame } from "@/components/tools/quiz-game";

export const metadata: Metadata = {
  title: "ইসলামী কুইজ – কুরআন, হাদীস, সীরাত ও ইতিহাস",
  description: "কুরআন, হাদীস, সীরাত, নবী-রাসূল, ইবাদত ও ইসলামের ইতিহাস নিয়ে কুইজ খেলুন – প্রতিটি উত্তরের সাথে ব্যাখ্যা ও সূত্র।",
  alternates: { canonical: "/quiz" },
};

export default function QuizPage() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-4 md:py-6">
      <Breadcrumbs items={[{ label: "হোম", href: "/" }, { label: "ইসলামী কুইজ" }]} />
      <header className="mb-5 text-center">
        <h1 className="text-[clamp(26px,5vw,34px)] font-bold text-[#0d3550]">ইসলামী কুইজ</h1>
        <p className="mx-auto mt-1 max-w-xl text-[15px] text-muted-foreground">খেলতে খেলতে শিখুন: প্রতিটি উত্তরের সাথে সংক্ষিপ্ত ব্যাখ্যা।</p>
      </header>
      <QuizGame />
    </section>
  );
}
