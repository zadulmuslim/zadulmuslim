import { longCache, WEEK } from "@/lib/cached";
import { ftsMatch } from "@/lib/fts";
import "server-only";
import { cache } from "react";
import { getDb } from "@/lib/db";
import { bnSearchVariants } from "@/lib/format";

export interface Surah {
  number: number;
  name_ar: string;
  name_bn: string;
  name_translit: string;
  meaning_bn: string;
  revelation: "meccan" | "medinan";
  ayah_count: number;
}

export interface Ayah {
  ayah: number;
  juz: number | null;
  text_ar: string;
  text_bn: string | null;
  has_notes: boolean;
}

const loadSurahs = longCache(async (): Promise<Surah[]> => {
  const db = (await getDb());
  if (!db) return [];
  const { data } = await db.from("quran_surahs").select("number, name_ar, name_bn, name_translit, meaning_bn, revelation, ayah_count").order("number");
  return (data ?? []) as Surah[];
}, "quran-surahs", WEEK);
export const getSurahs = cache(() => loadSurahs());

export async function getSurahWithAyahs(n: number): Promise<{ surah: Surah; ayahs: Ayah[] } | null> {
  const db = (await getDb());
  if (!db) return null;
  const surahs = await getSurahs();
  const surah = surahs.find((s) => s.number === n);
  if (!surah) return null;
  // Footnotes can be long; they are loaded on demand, so only a flag is fetched here.
  const { data } = await db.from("quran_ayahs").select("ayah, juz, text_ar, text_bn, has_notes").eq("surah", n).order("ayah").limit(300);
  const ayahs = (data ?? []) as Ayah[];
  return { surah, ayahs };
}

export async function getFootnotes(surah: number, ayah: number): Promise<string | null> {
  const db = (await getDb());
  if (!db) return null;
  const { data } = await db.from("quran_ayahs").select("footnotes_bn").eq("surah", surah).eq("ayah", ayah).maybeSingle();
  return data?.footnotes_bn ?? null;
}

const loadSources = longCache(async () => {
  const db = (await getDb());
  if (!db) return [];
  const { data } = await db.from("content_sources").select("key, title_bn, attribution, url, license, version").order("key");
  return data ?? [];
}, "content-sources", WEEK);
export const getSources = cache(() => loadSources());

/** Arabic-Indic numerals for ayah markers. */
export const arabicNum = (n: number) => n.toLocaleString("ar-EG", { useGrouping: false });

/**
 * Tanzil's text includes the Basmala at the start of each surah's first ayah.
 * For display it is shown once as the surah heading (the stored text is unchanged).
 */
export function splitBasmala(surah: number, ayah: number, text: string, basmala: string): string {
  if (surah === 1 || surah === 9 || ayah !== 1) return text;
  return text.startsWith(basmala) ? text.slice(basmala.length).trimStart() : text;
}

/** Ayahs whose Bengali translation contains the words (full-text index, reads only the matches). */
export async function searchAyahs(term: string, limit = 8) {
  const match = ftsMatch(term);
  if (!match) return { rows: [] as { surah: number; ayah: number; text_bn: string | null }[], count: 0 };
  const db = await getDb();
  const [{ results }, total] = await Promise.all([
    db.d1.prepare("SELECT surah, ayah, text_bn FROM quran_fts WHERE quran_fts MATCH ? ORDER BY surah, ayah LIMIT ?").bind(match, limit).all<{ surah: number; ayah: number; text_bn: string | null }>(),
    db.d1.prepare("SELECT count(*) AS n FROM quran_fts WHERE quran_fts MATCH ?").bind(match).first<{ n: number }>(),
  ]);
  return { rows: results ?? [], count: total?.n ?? 0 };
}

export interface RefAyah { surah: number; ayah: number; text_ar: string; text_bn: string | null }

/** Ayahs for a list of [surah, from, to?] references, in the given order. */
export async function getAyahsByRefs(refs: [number, number, number?][]): Promise<RefAyah[][]> {
  const db = await getDb();
  const stmts = refs.map(([s, a, b]) => db.d1.prepare("SELECT surah, ayah, text_ar, text_bn FROM quran_ayahs WHERE surah = ? AND ayah BETWEEN ? AND ? ORDER BY ayah").bind(s, a, b ?? a));
  const res = await db.d1.batch<RefAyah>(stmts);
  return res.map((r) => r.results ?? []);
}

/** Arabic without vowel marks and with unified letter forms, for matching what people type or say. */
export function normalizeArabic(s: string): string {
  return s
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[\u0622\u0623\u0625\u0671\u0672\u0673]/g, "\u0627")
    .replace(/\u0649/g, "\u064A")
    .replace(/\u0629/g, "\u0647")
    .replace(/\u0624/g, "\u0648")
    .replace(/\u0626/g, "\u064A")
    .replace(/[^\u0621-\u064A\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const arabicIndex = longCache(async () => {
  const db = await getDb();
  const { results } = await db.d1.prepare("SELECT surah, ayah, text_ar FROM quran_ayahs ORDER BY surah, ayah").all<{ surah: number; ayah: number; text_ar: string }>();
  return (results ?? []).map((r) => ({ surah: r.surah, ayah: r.ayah, norm: normalizeArabic(r.text_ar) }));
}, "quran-arabic-index", WEEK);

/** Ayahs whose Arabic text contains the (normalised) phrase. */
async function searchArabicDb(term: string, page = 1, size = 20) {
  const q = normalizeArabic(term);
  if (q.length < 2) return { rows: [] as RefAyah[], count: 0 };
  const hits = (await arabicIndex()).filter((r) => r.norm.includes(q));
  const pageHits = hits.slice((page - 1) * size, page * size);
  if (!pageHits.length) return { rows: [], count: hits.length };
  const groups = await getAyahsByRefs(pageHits.map((h) => [h.surah, h.ayah] as [number, number]));
  return { rows: groups.flat(), count: hits.length };
}

/** Bengali translation search with paging (full-text index). */
async function searchBengaliDb(term: string, page = 1, size = 20) {
  const match = ftsMatch(term);
  if (!match) return { rows: [] as RefAyah[], count: 0 };
  const db = await getDb();
  const [{ results }, total] = await Promise.all([
    db.d1
      .prepare("SELECT f.surah, f.ayah, a.text_ar, a.text_bn FROM quran_fts f JOIN quran_ayahs a ON a.surah = f.surah AND a.ayah = f.ayah WHERE quran_fts MATCH ? ORDER BY f.surah, f.ayah LIMIT ? OFFSET ?")
      .bind(match, size, (page - 1) * size)
      .all<RefAyah>(),
    db.d1.prepare("SELECT count(*) AS n FROM quran_fts WHERE quran_fts MATCH ?").bind(match).first<{ n: number }>(),
  ]);
  return { rows: results ?? [], count: total?.n ?? 0 };
}
/** The Quran never changes, so a search for the same words is answered from the cache. */
export const searchBengali = longCache(searchBengaliDb, "quran-search-bn", WEEK);

/**
 * Reads "2:255", "২:২৫৫", "2 255", "baqarah 255", "বাকারা ২৫৫" or a surah name as a place in the Quran.
 * Returns null when the text is not a reference (then it is searched as words).
 */
export function parseQuranRef(input: string, surahs: Surah[]): { surah: number; ayah?: number } | null {
  const t = input.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).trim().toLowerCase();
  let m = t.match(/^(\d{1,3})\s*[:.\s/-]\s*(\d{1,3})$/);
  if (m) {
    const s = Number(m[1]), a = Number(m[2]);
    const su = surahs.find((x) => x.number === s);
    return su ? { surah: s, ayah: Math.min(a, su.ayah_count) } : null;
  }
  m = t.match(/^(\d{1,3})$/);
  if (m) return Number(m[1]) >= 1 && Number(m[1]) <= 114 ? { surah: Number(m[1]) } : null;
  m = t.match(/^(.+?)\s*(\d{1,3})?$/);
  if (!m) return null;
  const raw = m[1]!.replace(/^(surah|sura|সূরা|সুরা)\s*/, "");
  // Loose keys so "baqarah", "Al-Baqara", "yasin" and "Yaseen" all meet.
  const latinKey = (x: string) => x.toLowerCase().replace(/^(al|an|ar|as|at|ad|az|ash|adh)[-\s]/, "").replace(/[^a-z]/g, "").replace(/aa/g, "a").replace(/ee/g, "i").replace(/oo/g, "u").replace(/(.)\1/g, "$1").replace(/h$/, "");
  const bnKey = (x: string) => x.replace(/^আল[-\s]?/, "").replace(/[-\s'’]/g, "").replace(/ী/g, "ি").replace(/ূ/g, "ু");
  const latin = /[a-z]/.test(raw);
  const key = latin ? latinKey(raw) : bnKey(raw);
  if (key.length < 3) return null;
  const k = (x: Surah) => (latin ? latinKey(x.name_translit) : bnKey(x.name_bn));
  const su = surahs.find((x) => k(x) === key) ?? surahs.find((x) => k(x).startsWith(key) || key.startsWith(k(x)));
  if (!su) return null;
  return { surah: su.number, ayah: m[2] ? Math.min(Number(m[2]), su.ayah_count) : undefined };
}

/** Arabic search, cached per phrase (the Quran never changes). */
export const searchArabic = longCache(searchArabicDb, "quran-search-ar", WEEK);
