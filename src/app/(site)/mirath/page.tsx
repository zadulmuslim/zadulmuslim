import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { MirathCalculator } from "@/components/tools/mirath-calculator";

export const metadata: Metadata = {
  title: "মিরাছ ক্যালকুলেটর – ইসলামী উত্তরাধিকার বণ্টন",
  description: "হানাফি মাযহাব অনুযায়ী মৃত ব্যক্তির সম্পদ ওয়ারিসদের মধ্যে বণ্টনের হিসাব: ঋণ, দাফন ও ওসিয়ত বাদ দিয়ে প্রত্যেকের অংশ, আউল ও রদসহ।",
  alternates: { canonical: "/mirath" },
};

const FAQ = [
  ["সম্পদ বণ্টনের আগে কী কী পরিশোধ করতে হয়?", "প্রথমে দাফন-কাফনের মাঝারি খরচ, তারপর ঋণ (স্ত্রীর বকেয়া দেনমোহরসহ), তারপর ওসিয়ত, যা সর্বোচ্চ অবশিষ্ট সম্পদের এক-তৃতীয়াংশ। এরপর বাকি সম্পদ ওয়ারিসদের মধ্যে বণ্টন হয়।"],
  ["ছেলে মেয়ের দ্বিগুণ পায় কেন?", "আল্লাহ তা'আলা সূরা আন-নিসার ১১ নম্বর আয়াতে এই বিধান দিয়েছেন। ইসলামে পরিবারের ভরণপোষণ, দেনমোহর ইত্যাদির দায়িত্ব পুরুষের, নারীর নয়।"],
  ["আউল ও রদ কী?", "নির্ধারিত অংশগুলোর যোগফল পুরো সম্পদের বেশি হলে সবার অংশ আনুপাতিক হারে কমানোকে আউল বলে। আর অংশ দেওয়ার পর কিছু বেঁচে গেলে এবং কোনো আসাবা না থাকলে তা স্বামী/স্ত্রী ছাড়া অন্য অংশীদারদের ফেরত দেওয়াকে রদ বলে।"],
  ["দাদা থাকলে ভাইয়েরা পায় কি?", "ইমাম আবু হানিফা (রহ.)-এর মতে দাদা বাবার মতো ভাই-বোনদের বঞ্চিত করেন। এই ক্যালকুলেটর সেই মত অনুসরণ করে।"],
  ["পালকপুত্র বা সৎ সন্তান কি ওয়ারিস?", "না। তবে মৃত ব্যক্তি তাদের জন্য এক-তৃতীয়াংশের মধ্যে ওসিয়ত করে যেতে পারেন।"],
] as const;

export default function MirathPage() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-4 md:py-6">
      <Breadcrumbs items={[{ label: "হোম", href: "/" }, { label: "মিরাছ ক্যালকুলেটর" }]} />
      <header className="mb-4">
        <h1 className="text-[clamp(24px,5vw,32px)] font-bold text-[#0d3550]">মিরাছ ক্যালকুলেটর</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">হানাফি মাযহাব অনুযায়ী উত্তরাধিকার বণ্টন: কে কত অংশ পাবেন, টাকায়ও।</p>
      </header>
      <MirathCalculator />
      <section aria-labelledby="faq" className="mt-8">
        <h2 id="faq" className="mb-3 text-xl font-bold text-[#0d3550]">সাধারণ জিজ্ঞাসা</h2>
        <div className="space-y-2">
          {FAQ.map(([q, a]) => (
            <details key={q} className="surface group px-4 py-3">
              <summary className="cursor-pointer list-none font-semibold text-[#0d3550]">{q}</summary>
              <p className="mt-2 text-[15px] leading-relaxed text-foreground/85">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </section>
  );
}
