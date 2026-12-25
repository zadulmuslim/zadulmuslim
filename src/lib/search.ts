import { HOUR, longCache } from "@/lib/cached";
import "server-only";
import { getDb } from "@/lib/db";
import { ftsMatch } from "@/lib/fts";
import { bnSearchVariants } from "@/lib/format";
import { getSurahs } from "@/lib/quran";
import { HADITH_BOOKS, searchBookHadiths } from "@/lib/hadith-books";
import { toBnDigits } from "@/lib/utils";

/**
 * Site-wide search used by the live search box and /search.
 * Each group returns a page of hits plus its total count.
 */
export const SEARCH_TYPES = ["quran", "kitab", "hadith", "qa", "articles", "lectures", "books"] as const;
export type SearchType = (typeof SEARCH_TYPES)[number];

export const TYPE_LABEL: Record<SearchType, string> = {
  quran: "আল-কুরআন",
  kitab: "হাদীসের কিতাব",
  hadith: "বিষয়ভিত্তিক হাদীস",
  qa: "প্রশ্নোত্তর",
  articles: "প্রবন্ধ",
  lectures: "অডিও-ভিডিও",
  books: "বই",
};

export interface Hit {
  title: string;
  href: string;
  snippet?: string;
  meta?: string;
}
export interface Group { type: SearchType; label: string; count: number; hits: Hit[] }
export interface Shortcut { title: string; href: string; hint: string }
export interface SearchResult { q: string; shortcuts: Shortcut[]; groups: Group[]; total: number }

import { SALAT_GUIDE } from "@/data/salat-guide";
import { SUNNAH_GUIDE } from "@/data/sunnah-guide";
import { HAJJ_GUIDE } from "@/data/hajj-guide";
import { ISLAMIC_NAMES } from "@/data/islamic-names";
const GUIDES = [SALAT_GUIDE, SUNNAH_GUIDE, HAJJ_GUIDE];

const BN_DIGITS = (s: string) => s.replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6));
const clean = (s: string) => s.replace(/[%,()*\\]/g, " ").replace(/\s+/g, " ").trim();
const stripMd = (s: string) => s.replace(/[#>*_`~\[\]!|]/g, "").replace(/\(https?:[^)]+\)/g, "").replace(/\s+/g, " ").trim();

/** ~160 characters around the first match (works with either Unicode form). */
function snippet(text: string | null | undefined, q: string, size = 160): string | undefined {
  if (!text) return undefined;
  const plain = stripMd(text).normalize("NFC");
  const variants = bnSearchVariants(q).map((v) => v.normalize("NFC").toLowerCase());
  const lower = plain.toLowerCase();
  let at = -1;
  for (const v of variants) {
    at = lower.indexOf(v);
    if (at >= 0) break;
  }
  if (at < 0) return plain.slice(0, size) + (plain.length > size ? "…" : "");
  const start = Math.max(0, at - 60);
  return (start > 0 ? "…" : "") + plain.slice(start, start + size) + (start + size < plain.length ? "…" : "");
}

const PAGE_SHORTCUTS: { keys: string[]; title: string; href: string; hint: string }[] = [
  { keys: ["নামাজ", "নামায", "সালাত", "ওয়াক্ত", "সময়সূচি", "prayer"], title: "নামাজের সময়সূচি", href: "/prayer-times", hint: "৬৪ জেলার আজকের সময়" },
  { keys: ["সাহরি", "সেহরি", "ইফতার", "রমযান", "রোজা", "রোযা"], title: "সাহরি ও ইফতারের সময়", href: "/prayer-times", hint: "আপনার জেলার সময়সূচি" },
  { keys: ["যাকাত", "জাকাত", "নিসাব", "zakat"], title: "যাকাত ক্যালকুলেটর", href: "/zakat", hint: "যাকাতের হিসাব করুন" },
  { keys: ["দোয়া", "দু'আ", "দুআ", "দোআ", "যিকির", "জিকির", "আযকার"], title: "দোয়া ও যিকির", href: "/dua", hint: "সহীহ হাদীসের দোয়া" },
  { keys: ["সীরাত", "নবীজির জীবনী", "রাসূলের জীবনী"], title: "সীরাত", href: "/seerah", hint: "রাসূলুল্লাহ ﷺ-এর জীবনী" },
  { keys: ["জীবনী", "সাহাবী", "খলীফা", "খলিফা"], title: "জীবনী", href: "/biography", hint: "সাহাবী ও মনীষীদের জীবনী" },
  { keys: ["প্রশ্ন করুন", "প্রশ্ন করব", "জানতে চাই", "মাসআলা জানতে"], title: "প্রশ্ন করুন", href: "/ask", hint: "আলেমদের কাছে প্রশ্ন পাঠান" },
  { keys: ["বয়ান", "ভিডিও", "ওয়াজ", "লেকচার"], title: "অডিও-ভিডিও", href: "/lectures", hint: "বয়ান, দরস, হামদ-নাত" },
  { keys: ["বই", "লাইব্রেরি", "পিডিএফ", "pdf"], title: "লাইব্রেরি", href: "/library", hint: "ইসলামী বই" },
  { keys: ["নামাজ শিক্ষা", "নামায শিক্ষা", "নামাজের নিয়ম", "ওযু", "অজু", "গোসল", "তায়াম্মুম", "salat"], title: "নামাজ শিক্ষা", href: "/salat", hint: "ওযু থেকে সালাম, ধাপে ধাপে" },
  { keys: ["সুন্নাহ", "সুন্নাত", "সুন্নত", "sunnah"], title: "দৈনন্দিন সুন্নাহ", href: "/sunnah", hint: "জীবনের প্রতিটি কাজের সুন্নাত" },
  { keys: ["হজ্জ", "হজ", "উমরা", "উমরাহ", "ইহরাম", "তাওয়াফ", "hajj", "umrah"], title: "হজ্জ ও উমরা গাইড", href: "/hajj", hint: "ধাপে ধাপে হজ্জ ও উমরা" },
  { keys: ["মিরাস", "মিরাছ", "উত্তরাধিকার", "ফারায়েজ", "সম্পত্তি বণ্টন"], title: "মিরাছ ক্যালকুলেটর", href: "/mirath", hint: "উত্তরাধিকার বণ্টন" },
  { keys: ["ফিতরা", "ফিতর", "সদকাতুল ফিতর"], title: "ফিতরা হিসাব", href: "/zakat?tab=fitra", hint: "সদকাতুল ফিতরের হিসাব" },
  { keys: ["তাসবীহ", "তাসবিহ", "তসবি", "জপ"], title: "ডিজিটাল তাসবীহ", href: "/tasbih", hint: "যিকির গণনা" },
  { keys: ["কিবলা", "কেবলা", "qibla"], title: "কিবলা নির্ণয়", href: "/qibla", hint: "কাবার দিক" },
  { keys: ["নাম", "ইসলামিক নাম", "ছেলের নাম", "মেয়ের নাম", "শিশুর নাম"], title: "ইসলামিক নাম", href: "/names", hint: "অর্থসহ ছেলে ও মেয়েদের নাম" },
  { keys: ["কুইজ", "quiz", "প্রতিযোগিতা"], title: "ইসলামী কুইজ", href: "/quiz", hint: "খেলতে খেলতে শিখুন" },
  { keys: ["তিলাওয়াত", "তেলাওয়াত", "কারী", "ক্বারী"], title: "কুরআন তিলাওয়াত শুনুন", href: "/lectures", hint: "বিখ্যাত কারীদের কণ্ঠে" },
  { keys: ["আয়াতুল কুরসী", "আয়াতুল কুরসি", "আয়াতুল কুরসি"], title: "আয়াতুল কুরসী (২:২৫৫)", href: "/quran/2#a-255", hint: "সূরা আল-বাকারা, আয়াত ২৫৫" },
];

const normName = (s: string) => s.normalize("NFC").toLowerCase().replace(/^(আল|আন|আত|আর|আস|আশ|আয|আদ|al|an|at|ar|as|ash|az|ad)[-\s']/, "").replace(/[-'’\s.]/g, "");

async function shortcuts(q: string): Promise<Shortcut[]> {
  const out: Shortcut[] = [];
  const ascii = BN_DIGITS(q).trim();
  const surahs = await getSurahs();
  // "2:255", "২:২৫৫", "2 255"
  const ref = ascii.match(/^(\d{1,3})\s*[:।.\s-]\s*(\d{1,3})$/);
  if (ref) {
    const s = surahs.find((x) => x.number === Number(ref[1]));
    const a = Number(ref[2]);
    if (s && a >= 1 && a <= s.ayah_count) out.push({ title: `সূরা ${s.name_bn}, আয়াত ${toBnDigits(a)}`, href: `/quran/${s.number}#a-${a}`, hint: "কুরআনের আয়াতে যান" });
  } else if (/^\d{1,3}$/.test(ascii)) {
    const s = surahs.find((x) => x.number === Number(ascii));
    if (s) out.push({ title: `সূরা ${toBnDigits(s.number)}: ${s.name_bn}`, href: `/quran/${s.number}`, hint: `${s.meaning_bn} · ${toBnDigits(s.ayah_count)} আয়াত` });
  }
  const n = normName(q.replace(/^সূরা\s*/, "").replace(/^surah?\s*/i, ""));
  if (n.length >= 2) {
    for (const s of surahs) {
      if ([s.name_bn, s.name_translit, s.name_ar].some((x) => normName(x).startsWith(n) || (n.length >= 4 && normName(x).includes(n)))) {
        out.push({ title: `সূরা ${s.name_bn}`, href: `/quran/${s.number}`, hint: `${s.meaning_bn} · ${toBnDigits(s.ayah_count)} আয়াত · ${s.revelation === "meccan" ? "মাক্কী" : "মাদানী"}` });
      }
      if (out.length >= 4) break;
    }
  }
  const lq = q.normalize("NFC").toLowerCase();
  for (const p of PAGE_SHORTCUTS) {
    if (p.keys.some((k) => lq.includes(k.normalize("NFC").toLowerCase()) || (lq.length >= 3 && k.normalize("NFC").toLowerCase().startsWith(lq)))) {
      if (!out.some((o) => o.href === p.href)) out.push({ title: p.title, href: p.href, hint: p.hint });
    }
  }
  // Learning-guide chapters and sections (নামাজ শিক্ষা, সুন্নাহ, হজ্জ).
  if (lq.length >= 2) {
    for (const g of GUIDES) {
      for (const c of g.chapters) {
        const inTitle = c.title.normalize("NFC").toLowerCase().includes(lq);
        const sec = inTitle ? undefined : c.sections.find((x) => x.title.normalize("NFC").toLowerCase().includes(lq));
        if (inTitle || sec) {
          const href = `${g.base}/${c.slug}${sec ? `#${sec.id}` : ""}`;
          if (!out.some((o) => o.href === href)) out.push({ title: sec ? `${c.title}: ${sec.title}` : c.title, href, hint: g.title });
        }
        if (out.length >= 7) break;
      }
    }
    // An Islamic name typed in full.
    const name = ISLAMIC_NAMES.find((x) => x.bn.normalize("NFC") === q.normalize("NFC").trim());
    if (name) out.push({ title: `${name.bn} (${name.ar})`, href: `/names?tab=${name.gender}&q=${encodeURIComponent(name.bn)}`, hint: `নামের অর্থ: ${name.meaning}` });
  }
  return out.slice(0, 7);
}

const orIlike = (cols: string[], q: string) => bnSearchVariants(q).flatMap((v) => cols.map((c) => `${c}.ilike.%${v}%`)).join(",");

async function searchType(type: SearchType, q: string, limit: number, offset: number): Promise<Group> {
  const db = (await getDb());
  const empty = { type, label: TYPE_LABEL[type], count: 0, hits: [] };
  if (!db) return empty;
  const range = [offset, offset + limit - 1] as const;
  switch (type) {
    case "quran": {
      const match = ftsMatch(q);
      if (!match) return empty;
      const [{ results }, total, surahs] = await Promise.all([
        db.d1.prepare("SELECT surah, ayah, text_bn FROM quran_fts WHERE quran_fts MATCH ? ORDER BY surah, ayah LIMIT ? OFFSET ?").bind(match, limit, offset).all<{ surah: number; ayah: number; text_bn: string }>(),
        db.d1.prepare("SELECT count(*) AS n FROM quran_fts WHERE quran_fts MATCH ?").bind(match).first<{ n: number }>(),
        getSurahs(),
      ]);
      return { ...empty, count: total?.n ?? 0, hits: (results ?? []).map((a) => ({ title: `সূরা ${surahs.find((s) => s.number === a.surah)?.name_bn ?? ""} · ${toBnDigits(a.surah)}:${toBnDigits(a.ayah)}`, href: `/quran/${a.surah}#a-${a.ayah}`, snippet: snippet(a.text_bn, q) })) };
    }
    case "kitab": {
      const { rows, total } = await searchBookHadiths(q, { size: limit, page: Math.floor(offset / limit) + 1 });
      return { ...empty, count: total, hits: rows.map((h) => ({ title: `${HADITH_BOOKS.find((b) => b.slug === h.book)?.name_bn ?? h.book}, হাদীস ${toBnDigits(h.num)}`, href: `/hadith/books/${h.book}/${h.num}`, snippet: h.snippet.replace(/<\/?mark>/g, ""), meta: h.grades[0]?.grade })) };
    }
    case "hadith": {
      const match = ftsMatch(q);
      if (!match) return empty;
      const where = "WHERE id IN (SELECT rowid FROM hadiths_fts WHERE hadiths_fts MATCH ?)";
      const [{ results }, total] = await Promise.all([
        db.d1.prepare(`SELECT id, title_bn, hadeeth_bn, grade_bn, attribution_bn FROM hadiths ${where} ORDER BY id LIMIT ? OFFSET ?`).bind(match, limit, offset).all<{ id: number; title_bn: string; hadeeth_bn: string; grade_bn: string | null; attribution_bn: string | null }>(),
        db.d1.prepare(`SELECT count(*) AS n FROM hadiths ${where}`).bind(match).first<{ n: number }>(),
      ]);
      return { ...empty, count: total?.n ?? 0, hits: (results ?? []).map((h) => ({ title: h.title_bn, href: `/hadith/${h.id}`, snippet: snippet(h.hadeeth_bn, q), meta: [h.grade_bn && h.grade_bn.length < 20 ? h.grade_bn : null, h.attribution_bn].filter(Boolean).join(" · ") })) };
    }
    case "qa": {
      const { data, count } = await db.from("questions").select("slug, title, question, answer, question_categories(name_bn)", { count: "exact" }).eq("status", "answered").eq("is_public", true).or(orIlike(["title", "question", "answer"], q)).order("published_at", { ascending: false }).range(...range);
      return { ...empty, count: count ?? 0, hits: (data ?? []).map((r) => ({ title: r.title, href: `/qa/${r.slug}`, snippet: snippet(`${r.question ?? ""} ${r.answer ?? ""}`, q), meta: (r.question_categories as { name_bn: string } | null)?.name_bn ?? undefined })) };
    }
    case "articles": {
      const { data, count } = await db.from("articles").select("slug, title, excerpt, body, article_categories(name_bn)", { count: "exact" }).eq("status", "published").or(orIlike(["title", "excerpt", "body"], q)).order("published_at", { ascending: false }).range(...range);
      return { ...empty, count: count ?? 0, hits: (data ?? []).map((r) => ({ title: r.title, href: `/articles/${r.slug}`, snippet: snippet(`${r.excerpt ?? ""} ${r.body ?? ""}`, q), meta: (r.article_categories as { name_bn: string } | null)?.name_bn ?? undefined })) };
    }
    case "lectures": {
      const { data, count } = await db.from("lectures").select("slug, title, speaker, description", { count: "exact" }).eq("status", "published").or(orIlike(["title", "speaker", "description"], q)).order("published_at", { ascending: false }).range(...range);
      return { ...empty, count: count ?? 0, hits: (data ?? []).map((r) => ({ title: r.title, href: `/lectures/${r.slug}`, snippet: snippet(r.description, q), meta: r.speaker ?? undefined })) };
    }
    case "books": {
      const { data, count } = await db.from("books").select("slug, title, author_name, description", { count: "exact" }).eq("status", "published").or(orIlike(["title", "author_name", "description", "subject"], q)).order("published_at", { ascending: false }).range(...range);
      return { ...empty, count: count ?? 0, hits: (data ?? []).map((r) => ({ title: r.title, href: `/library/${r.slug}`, snippet: snippet(r.description, q), meta: r.author_name ?? undefined })) };
    }
  }
}

async function searchUncached(rawQ: string, opts: { types?: SearchType[]; limit?: number; offset?: number } = {}): Promise<SearchResult> {
  const q = clean(rawQ).slice(0, 80);
  if (q.length < 2 && !/^\d{1,3}$/.test(BN_DIGITS(q))) return { q, shortcuts: [], groups: [], total: 0 };
  const types = opts.types?.length ? opts.types : [...SEARCH_TYPES];
  const [sc, ...groups] = await Promise.all([
    opts.offset ? Promise.resolve([]) : shortcuts(q),
    ...types.map((t) => searchType(t, q, opts.limit ?? 4, opts.offset ?? 0).catch(() => ({ type: t, label: TYPE_LABEL[t], count: 0, hits: [] }))),
  ]);
  return { q, shortcuts: sc as Shortcut[], groups: groups as Group[], total: (groups as Group[]).reduce((s, g) => s + g.count, 0) };
}

/** Search results kept for an hour: the same words typed by many readers read the database once. */
export const search = longCache(searchUncached, "site-search", HOUR);
