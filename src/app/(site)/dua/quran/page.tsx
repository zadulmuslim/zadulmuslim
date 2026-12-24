import type { Metadata } from "next";
import { DuaShell } from "@/components/hadith/dua-view";
import { GuideBlock } from "@/components/guide/guide-blocks";
import { QURAN_DUAS } from "@/data/quran-duas";

export const revalidate = false; // fixed content: kept until the next release
export const metadata: Metadata = {
  title: "কুরআনের দু'আ – রাব্বানা দু'আসমূহ",
  description: "কুরআনে বর্ণিত নবীদের ও মুমিনদের দু'আ: আরবি, বাংলা অর্থ ও কারীর তিলাওয়াতসহ।",
  alternates: { canonical: "/dua/quran" },
};

export default function QuranDuasPage() {
  return (
    <DuaShell active="quran">
      <h2 className="mb-4 text-xl font-bold text-[#0d3550]">কুরআনের দু'আ</h2>
      <div className="space-y-4">
        {QURAN_DUAS.map((d) => <GuideBlock key={d.at.join(":")} block={{ t: "quran", title: d.title, at: d.at }} />)}
      </div>
    </DuaShell>
  );
}
