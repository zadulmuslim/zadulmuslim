import type { MetadataRoute } from "next";
import { sectionPages, siteConfig } from "@/config/site";
import { getDb } from "@/lib/db";
import { DUA_SECTIONS } from "@/lib/hadith";
import { HADITH_BOOKS, getChapters } from "@/lib/hadith-books";
import { SALAT_GUIDE } from "@/data/salat-guide";
import { SUNNAH_GUIDE } from "@/data/sunnah-guide";
import { HAJJ_GUIDE } from "@/data/hajj-guide";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url;
  const fixed: MetadataRoute.Sitemap = ["", "/quran", "/hadith", "/dua", "/qa", "/articles", "/seerah", "/biography", "/lectures", "/library", "/prayer-times", "/zakat", "/mirath", "/tasbih", "/qibla", "/names", "/quiz", "/salat", "/sunnah", "/hajj", "/hadith?tab=topics", "/ask", "/about", "/contact", "/privacy", "/terms", ...Object.keys(sectionPages).map((s) => `/${s}`)].map((path) => ({
    url: `${base}${path}`,
    changeFrequency: path === "" ? "daily" : "weekly",
    priority: path === "" ? 1 : 0.7,
  }));
  const db = (await getDb());
  if (!db) return fixed;
  const [qa, articles, hadiths, cats, lectures, books] = await Promise.all([
    db.from("questions").select("slug, updated_at").eq("status", "answered").eq("is_public", true).limit(5000),
    db.from("articles").select("slug, updated_at").eq("status", "published").limit(5000),
    // The API returns at most 1,000 rows per request, so hadith ids come in pages.
    Promise.all([0, 1, 2, 3].map((i) => db.from("hadiths").select("id").order("id").range(i * 1000, i * 1000 + 999))).then((pages) => ({ data: pages.flatMap((p) => p.data ?? []) })),
    db.from("hadith_categories").select("id").limit(1000),
    db.from("lectures").select("slug, updated_at").eq("status", "published").limit(5000),
    db.from("books").select("slug, updated_at").eq("status", "published").limit(5000),
  ]);
  const guides = [SALAT_GUIDE, SUNNAH_GUIDE, HAJJ_GUIDE].flatMap((g) => g.chapters.map((c) => ({ url: `${base}${g.base}/${c.slug}`, changeFrequency: "monthly" as const, priority: 0.8 })));
  const bookChapters = await Promise.all(HADITH_BOOKS.map(async (b) => (await getChapters(b.slug).catch(() => [])).map((c) => ({ url: `${base}/hadith/books/${b.slug}/chapter/${c.num}`, changeFrequency: "yearly" as const, priority: 0.6 }))));
  return [
    ...fixed,
    ...guides,
    ...HADITH_BOOKS.map((b) => ({ url: `${base}/hadith/books/${b.slug}`, changeFrequency: "yearly" as const, priority: 0.8 })),
    ...bookChapters.flat(),
    ...(qa.data ?? []).filter((q) => q.slug).map((q) => ({ url: `${base}/qa/${encodeURIComponent(q.slug!)}`, lastModified: q.updated_at, priority: 0.8 })),
    ...(articles.data ?? []).map((a) => ({ url: `${base}/articles/${encodeURIComponent(a.slug)}`, lastModified: a.updated_at, priority: 0.8 })),
    ...Array.from({ length: 114 }, (_, i) => ({ url: `${base}/quran/${i + 1}`, changeFrequency: "yearly" as const, priority: 0.9 })),
    ...DUA_SECTIONS.map((d) => ({ url: `${base}/dua/${d.id}`, priority: 0.7 })),
    ...(cats.data ?? []).map((c) => ({ url: `${base}/hadith/category/${c.id}`, priority: 0.5 })),
    ...(hadiths.data ?? []).map((h) => ({ url: `${base}/hadith/${h.id}`, priority: 0.6 })),
    ...(lectures.data ?? []).map((l) => ({ url: `${base}/lectures/${encodeURIComponent(l.slug)}`, lastModified: l.updated_at, priority: 0.6 })),
    ...(books.data ?? []).map((b) => ({ url: `${base}/library/${encodeURIComponent(b.slug)}`, lastModified: b.updated_at, priority: 0.6 })),
  ];
}
