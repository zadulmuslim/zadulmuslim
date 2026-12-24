import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GuideChapterView } from "@/components/guide/guide-views";
import { SUNNAH_GUIDE } from "@/data/sunnah-guide";

export const revalidate = false; // fixed content: kept until the next release
/** Each page is built on its first visit, then served from the cache. */
export async function generateStaticParams() { return []; }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = SUNNAH_GUIDE.chapters.find((x) => x.slug === slug);
  return c ? { title: `${c.title} – সুন্নাহ`, description: c.summary, alternates: { canonical: `/sunnah/${c.slug}` } } : {};
}

export default async function SunnahChapterPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!SUNNAH_GUIDE.chapters.some((c) => c.slug === slug)) notFound();
  return <GuideChapterView guide={SUNNAH_GUIDE} slug={slug} />;
}
