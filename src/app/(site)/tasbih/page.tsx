import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/content/breadcrumbs";
import { Tasbih } from "@/components/tools/tasbih";

export const metadata: Metadata = { title: "ডিজিটাল তাসবীহ", description: "সুবহানাল্লাহ, আলহামদুলিল্লাহ, আল্লাহু আকবারসহ যিকির গণনা – লক্ষ্য ও কম্পনসহ অনলাইন তাসবীহ।", alternates: { canonical: "/tasbih" } };

export default function TasbihPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-4 md:py-6">
      <Breadcrumbs items={[{ label: "হোম", href: "/" }, { label: "তাসবীহ" }]} />
      <h1 className="mb-4 text-center text-2xl font-bold text-[#0d3550]">ডিজিটাল তাসবীহ</h1>
      <Tasbih />
    </section>
  );
}
