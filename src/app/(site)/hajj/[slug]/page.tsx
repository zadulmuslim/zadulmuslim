import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GuideChapterView } from "@/components/guide/guide-views";
import { HAJJ_GUIDE } from "@/data/hajj-guide";

export const revalidate = 2592000;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = HAJJ_GUIDE.chapters.find((x) => x.slug === slug);
  return c ? { title: `${c.title} – হজ্জ ও উমরা`, description: c.summary, alternates: { canonical: `/hajj/${c.slug}` } } : {};
}

export default async function HajjChapterPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!HAJJ_GUIDE.chapters.some((c) => c.slug === slug)) notFound();
  return <GuideChapterView guide={HAJJ_GUIDE} slug={slug} />;
}
