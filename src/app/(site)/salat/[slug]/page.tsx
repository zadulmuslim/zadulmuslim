import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GuideChapterView } from "@/components/guide/guide-views";
import { SALAT_GUIDE } from "@/data/salat-guide";

export const revalidate = 2592000;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = SALAT_GUIDE.chapters.find((x) => x.slug === slug);
  return c ? { title: `${c.title} – নামাজ শিক্ষা`, description: c.summary, alternates: { canonical: `/salat/${c.slug}` } } : {};
}

export default async function SalatChapterPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!SALAT_GUIDE.chapters.some((c) => c.slug === slug)) notFound();
  return <GuideChapterView guide={SALAT_GUIDE} slug={slug} />;
}
