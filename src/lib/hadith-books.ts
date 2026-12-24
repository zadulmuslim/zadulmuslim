import "server-only";
import { cache } from "react";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { D1Database } from "@/lib/db/types-d1";
import BOOKS from "@/data/hadith-books.json";
import { longCache, WEEK } from "@/lib/cached";

/** The six books, Muwatta Malik and Arba'in Nawawi (Bengali + Arabic) – stored in the HADITH_DB database. */
export interface HadithBook { slug: string; name_bn: string; name_ar: string; title_bn: string; author_bn: string; about_bn: string; hadith_count: number; chapter_count: number }
export interface BookChapter { num: number; name_bn: string; name_en: string; first: number | null; last: number | null; count: number }
export interface BookHadith { id: number; book: string; num: number; ar_num: number | null; chapter: number; text_bn: string; text_ar: string; grades: { name: string; grade: string }[] }

export const HADITH_BOOKS = BOOKS as HadithBook[];
export const getBook = (slug: string) => HADITH_BOOKS.find((b) => b.slug === slug) ?? null;

async function hdb(): Promise<D1Database> {
  const { env } = await getCloudflareContext({ async: true });
  const db = (env as { HADITH_DB?: D1Database }).HADITH_DB;
  if (!db) throw new Error('D1 binding "HADITH_DB" is not configured');
  return db;
}

type Row = Omit<BookHadith, "grades"> & { grades: string };
const parse = (r: Row): BookHadith => ({ ...r, grades: safeGrades(r.grades) });
function safeGrades(s: string) {
  try { return JSON.parse(s) as BookHadith["grades"]; } catch { return []; }
}

const chaptersOf = longCache(async (book: string): Promise<BookChapter[]> => {
  const db = await hdb();
  const { results } = await db.prepare("SELECT num, name_bn, name_en, first, last, count FROM hb_chapters WHERE book = ? ORDER BY num").bind(book).all<BookChapter>();
  return results ?? [];
}, "hb-chapters", WEEK);
export const getChapters = cache((book: string) => chaptersOf(book));

/** One page of a chapter. The total comes from hb_chapters (already loaded), not a count over the hadiths. */
async function chapterHadithsUncached(book: string, chapter: number, page: number, size = 20) {
  const db = await hdb();
  const [{ results }, chapters] = await Promise.all([
    db.prepare("SELECT id, book, num, ar_num, chapter, text_bn, text_ar, grades FROM hb_hadiths WHERE book = ? AND chapter = ? ORDER BY num LIMIT ? OFFSET ?").bind(book, chapter, size, (page - 1) * size).all<Row>(),
    getChapters(book),
  ]);
  return { rows: (results ?? []).map(parse), total: chapters.find((c) => c.num === chapter)?.count ?? (results?.length ?? 0) };
}

export async function getBookHadith(book: string, num: number) {
  const db = await hdb();
  const h = await db.prepare("SELECT id, book, num, ar_num, chapter, text_bn, text_ar, grades FROM hb_hadiths WHERE book = ? AND num = ?").bind(book, num).first<Row>();
  if (!h) return null;
  const [prev, next] = await Promise.all([
    db.prepare("SELECT num FROM hb_hadiths WHERE book = ? AND num < ? ORDER BY num DESC LIMIT 1").bind(book, num).first<{ num: number }>(),
    db.prepare("SELECT num FROM hb_hadiths WHERE book = ? AND num > ? ORDER BY num LIMIT 1").bind(book, num).first<{ num: number }>(),
  ]);
  return { hadith: parse(h), prev: prev?.num ?? null, next: next?.num ?? null };
}

/** Full-text search over the Bengali text; numbers ("৫২", "52") also match a hadith number. */
export async function searchBookHadiths(q: string, opts: { book?: string; page?: number; size?: number } = {}) {
  const db = await hdb();
  const size = opts.size ?? 20, page = Math.max(1, opts.page ?? 1);
  const latin = q.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
  const asNum = /^\s*\d+(\.\d+)?\s*$/.test(latin) ? Number(latin) : null;
  const terms = q.replace(/["'*^(){}:]/g, " ").split(/\s+/).filter((t) => t.length > 1).slice(0, 8);
  if (!terms.length && asNum === null) return { rows: [] as (BookHadith & { snippet: string })[], total: 0 };

  if (asNum !== null) {
    const where = opts.book ? "WHERE num = ? AND book = ?" : "WHERE num = ?";
    const args = opts.book ? [asNum, opts.book] : [asNum];
    const { results } = await db.prepare(`SELECT id, book, num, ar_num, chapter, text_bn, text_ar, grades FROM hb_hadiths ${where} LIMIT 20`).bind(...args).all<Row>();
    const rows = (results ?? []).map((r) => ({ ...parse(r), snippet: r.text_bn.slice(0, 240) }));
    return { rows, total: rows.length };
  }
  const match = terms.map((t) => `"${t}"*`).join(" "); // prefix match: "নিয়" finds নিয়ত, নিয়্যাত
  const bookSql = opts.book ? " AND h.book = ?" : "";
  const args: unknown[] = opts.book ? [match, opts.book] : [match];
  const [{ results }, total] = await Promise.all([
    db.prepare(
      `SELECT h.id, h.book, h.num, h.ar_num, h.chapter, h.text_bn, '' AS text_ar, h.grades, snippet(hb_fts, 0, '<mark>', '</mark>', ' … ', 28) AS snippet
       FROM hb_fts JOIN hb_hadiths h ON h.id = hb_fts.rowid WHERE hb_fts MATCH ?${bookSql} ORDER BY rank LIMIT ? OFFSET ?`,
    ).bind(...args, size, (page - 1) * size).all<Row & { snippet: string }>(),
    db.prepare(`SELECT count(*) AS n FROM hb_fts JOIN hb_hadiths h ON h.id = hb_fts.rowid WHERE hb_fts MATCH ?${bookSql}`).bind(...args).first<{ n: number }>(),
  ]);
  return { rows: (results ?? []).map((r) => ({ ...parse(r), snippet: r.snippet })), total: total?.n ?? 0 };
}

const GRADE_BN: Record<string, string> = {
  sahih: "সহীহ", hasan: "হাসান", "hasan sahih": "হাসান সহীহ", daif: "যঈফ", "da'if": "যঈফ", "daif jiddan": "খুবই যঈফ",
  "isnaad sahih": "সনদ সহীহ", "isnad sahih": "সনদ সহীহ", "sahih isnaad": "সনদ সহীহ", "isnaad hasan": "সনদ হাসান", "isnad hasan": "সনদ হাসান", "isnaad daif": "সনদ যঈফ", "isnad daif": "সনদ যঈফ",
  "hasan sahih gharib": "হাসান সহীহ গরীব", "hasan gharib": "হাসান গরীব", gharib: "গরীব", "sahih mauquf": "সহীহ মাওকুফ", "sahih maqtu": "সহীহ মাকতু", "daif isnaad": "সনদ যঈফ",
  maudu: "মাওযু (জাল)", "mawdu'": "মাওযু (জাল)", munkar: "মুনকার", shadh: "শায", "sahih li ghairihi": "সহীহ লিগাইরিহী", "hasan li ghairihi": "হাসান লিগাইরিহী",
};
const GRADER_BN: Record<string, string> = { "Al-Albani": "আলবানী", "Zubair Ali Zai": "যুবাইর আলী যাঈ", "Muhammad Muhyi Al-Din Abdul Hamid": "মুহিউদ্দীন আব্দুল হামীদ", "Shuaib Al Arnaut": "শুআইব আরনাউত", "Ahmad Muhammad Shakir": "আহমাদ শাকির" };
export function gradeBn(g: string) {
  const k = g.trim().toLowerCase().replace(/\s*\(.*\)$/, "");
  return GRADE_BN[k] ?? g;
}
export const graderBn = (n: string) => GRADER_BN[n] ?? n;
/** Bukhari and Muslim need no grading: every hadith in them is sahih by consensus. */
export const isSahihBook = (slug: string) => slug === "bukhari" || slug === "muslim";
export const fmtNum = (n: number) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]!);

/** Props for the client hadith card. */
export function toCard(h: BookHadith, book: HadithBook, chapterName?: string) {
  const tone = (g: string): "sahih" | "hasan" | "daif" | "other" => { const k = g.toLowerCase(); return k.includes("sahih") ? "sahih" : k.includes("hasan") ? "hasan" : k.includes("da") || k.includes("mau") || k.includes("munkar") ? "daif" : "other"; };
  const grades = isSahihBook(book.slug) ? [{ name: "", grade: "সহীহ", tone: "sahih" as const }] : h.grades.map((g) => ({ name: graderBn(g.name), grade: gradeBn(g.grade), tone: tone(g.grade) }));
  return { book: book.slug, bookName: book.name_bn, num: h.num, numLabel: fmtNum(h.num), intlLabel: h.ar_num != null && Math.floor(h.ar_num) !== h.num ? fmtNum(Math.floor(h.ar_num)) : undefined, chapterName, text_bn: h.text_bn, text_ar: h.text_ar, grades, href: `/hadith/books/${book.slug}/${h.num}` };
}

/** Hadiths in the books database: the fixed per-book totals, so no table scan on every page view. */
export async function countBookHadiths(): Promise<number> {
  return HADITH_BOOKS.reduce((s, b) => s + b.hadith_count, 0);
}

/** A page of a chapter never changes between releases. */
export const chapterHadiths = longCache(chapterHadithsUncached, "hb-chapter-page", WEEK);
