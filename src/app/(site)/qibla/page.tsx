import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { Qibla } from "@/components/tools/qibla";

export const metadata: Metadata = { title: "কিবলা নির্ণয়", description: "আপনার অবস্থান থেকে কাবার দিক ও দূরত্ব – ফোনের কম্পাসসহ কিবলা কম্পাস।", alternates: { canonical: "/qibla" } };

export default function QiblaPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-4 md:py-6">
      <Breadcrumbs items={[{ label: "হোম", href: "/" }, { label: "কিবলা" }]} />
      <h1 className="mb-4 text-center text-2xl font-bold text-[#0d3550]">কিবলা নির্ণয়</h1>
      <Qibla />
    </section>
  );
}
