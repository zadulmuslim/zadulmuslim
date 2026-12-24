// Shared shape for step-by-step learning guides (নামাজ শিক্ষা, হজ্জ ও উমরা).
import refMap from "@/data/hadith-ref-map.json";
import books from "@/data/hadith-books.json";
import { toBnDigits } from "@/lib/utils";

/** "bukhari:247" (standard numbering; Muslim uses Abd al-Baqi's) or free text such as "সূরা বাকারা ২:১৮৩". */
export type Ref = string;

export type Block =
  | { t: "p"; text: string }
  | { t: "steps"; items: string[] }
  | { t: "list"; items: string[] }
  | { t: "dua"; title?: string; ar: string; tr: string; bn: string; refs?: Ref[]; note?: string }
  | { t: "quran"; title?: string; at: [number, number, number?]; tr?: string }
  | { t: "table"; head: string[]; rows: string[][]; caption?: string }
  | { t: "note"; text: string; tone?: "info" | "warn" }
  | { t: "items"; items: { text: string; refs?: Ref[] }[] };

export interface GuideSection { id: string; title: string; blocks: Block[] }
export interface GuideChapter { slug: string; title: string; summary: string; icon: string; sections: GuideSection[] }
export interface Guide { base: string; title: string; short: string; ar: string; intro: string; storageKey: string; chapters: GuideChapter[] }

const BOOK_NAMES = new Map((books as { slug: string; name_bn: string }[]).map((b) => [b.slug, b.name_bn]));

/** Turns a reference into a label and, for hadith in our collections, a link to the hadith page. */
export function resolveRef(ref: Ref): { label: string; href?: string } {
  const m = /^([a-z]+):(\d+)$/.exec(ref);
  if (!m) return { label: ref };
  const [, book, n] = m as unknown as [string, string, string];
  const name = BOOK_NAMES.get(book);
  if (!name) return { label: ref };
  const siteNum = (refMap as Record<string, number>)[ref] ?? Number(n);
  return { label: `${name} ${toBnDigits(n)}`, href: `/hadith/books/${book}/${siteNum}` };
}

export function chapterIndex(g: Guide, slug: string) {
  const i = g.chapters.findIndex((c) => c.slug === slug);
  return { i, chapter: g.chapters[i], prev: g.chapters[i - 1], next: g.chapters[i + 1] };
}
