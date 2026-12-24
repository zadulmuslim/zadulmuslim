import type { Metadata } from "next";
import { CollectionPage } from "@/components/content/collection-page";
import { PersonCards } from "@/components/content/person-cards";

export const revalidate = false; // fixed content: kept until the next release
export const metadata: Metadata = {
  title: "জীবনী – সাহাবী ও মুসলিম মনীষী",
  description: "আশারায়ে মুবাশশারা, উম্মাহাতুল মুমিনীন, চার ইমাম ও হাদীসের ইমামদের পরিচিতি এবং বিস্তারিত জীবনী।",
  alternates: { canonical: "/biography" },
};

export default function BiographyPage() {
  return (
    <CollectionPage
      slug="biography"
      title="জীবনী"
      intro="খুলাফায়ে রাশেদীন, সাহাবায়ে কেরাম ও ইসলামের মহান ইমামদের জীবন থেকে শিক্ষা – নির্ভরযোগ্য সূত্রের আলোকে সংক্ষিপ্ত জীবনী।"
      listTitle="বিস্তারিত জীবনী"
    >
      <PersonCards />
    </CollectionPage>
  );
}
