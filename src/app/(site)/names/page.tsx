import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { NameFinder } from "@/components/tools/name-finder";
import { RefLinks } from "@/components/guide/guide-blocks";

export const metadata: Metadata = {
  title: "ইসলামিক নাম – অর্থসহ ছেলে ও মেয়েদের নাম",
  description: "নবী, সাহাবী ও কুরআনের শব্দ থেকে নেওয়া ছেলে ও মেয়েদের সুন্দর ইসলামিক নাম, আরবি বানান ও বাংলা অর্থসহ। নাম বা অর্থ দিয়ে খুঁজুন, প্রিয় তালিকায় রাখুন।",
  alternates: { canonical: "/names" },
};

const TIPS = [
  { text: "আল্লাহর কাছে সবচেয়ে প্রিয় নাম আব্দুল্লাহ ও আব্দুর রহমান।", refs: ["muslim:2132"] },
  { text: "আল্লাহর গুণবাচক নামের আগে \"আব্দ\" (বান্দা) যোগ করে নাম রাখা উত্তম, যেমন আব্দুল করীম। শুধু \"রহমান\" বা \"খালিক\" নাম রাখা যায় না।" },
  { text: "নবী-রাসূল, সাহাবী ও নেককারদের নামে নাম রাখা ভালো; খারাপ অর্থবোধক নাম রাখা নিষেধ।" },
  { text: "জন্মের সপ্তম দিনে আকীকা করে নাম রাখা সুন্নাত, তবে আগে বা পরে রাখাও জায়েয।" },
];

export default async function NamesPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  const { tab, q } = await searchParams;
  return (
    <section className="mx-auto max-w-6xl px-4 py-4 md:py-6">
      <Breadcrumbs items={[{ label: "হোম", href: "/" }, { label: "ইসলামিক নাম" }]} />
      <header className="mb-5 text-center">
        <h1 className="text-[clamp(26px,5vw,34px)] font-bold text-[#0d3550]">ইসলামিক নাম</h1>
        <p className="mx-auto mt-1 max-w-xl text-[15px] text-muted-foreground">সুন্দর অর্থবহ ছেলে ও মেয়েদের নাম, আরবি বানান ও বাংলা অর্থসহ।</p>
      </header>
      <NameFinder initialTab={tab === "girl" || tab === "fav" ? tab : "boy"} initialQ={q?.slice(0, 30) ?? ""} />
      <section aria-labelledby="naming" className="surface mt-8 p-5">
        <h2 id="naming" className="mb-3 text-lg font-bold text-[#0d3550]">নাম রাখার সুন্নাত</h2>
        <ul className="space-y-2.5">
          {TIPS.map((t) => (
            <li key={t.text} className="text-[15px] leading-relaxed">
              {t.text}
              {t.refs && <RefLinks refs={t.refs} className="mt-0.5" />}
            </li>
          ))}
        </ul>
      </section>
    </section>
  );
}
