import { CONTENT, DAY, HOUR, WEEK, longCache } from "@/lib/cached";
import "server-only";
import { getDb } from "@/lib/db";
import { toBnDigits } from "@/lib/utils";

export interface FeedItem {
  kind: "qa" | "article";
  id: string;
  href: string;
  title: string;
  excerpt: string;
  category: { name: string; href: string } | null;
  author: string;
  publishedAt: string | null;
  readingMinutes: number | null;
  imageUrl: string | null;
  comments: number;
  reactions: number;
}

/** Markdown → short plain text for previews. */
export function plainText(md: string | null | undefined, max = 260): string {
  const text = (md ?? "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? `${text.slice(0, max).replace(/\s+\S*$/, "")}…` : text;
}

/** Latest answered questions and articles, newest first, with comment and reaction counts. */
async function getHomeFeedDb(limit = 14): Promise<FeedItem[]> {
  const db = await getDb();
  const [qs, as] = await Promise.all([
    db
      .from("questions")
      .select("id, slug, title, question, published_at, question_categories(name_bn, slug)")
      .eq("status", "answered")
      .eq("is_public", true)
      .order("published_at", { ascending: false })
      .limit(limit),
    db
      .from("articles")
      .select("id, slug, title, excerpt, body, author_name, reading_minutes, published_at, article_categories(name_bn, slug), media:featured_media_id(public_url)")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(limit),
  ]);

  const items: FeedItem[] = [
    ...(qs.data ?? []).map((q): FeedItem => {
      const cat = q.question_categories as { name_bn: string; slug: string } | null;
      return {
        kind: "qa", id: q.id, href: `/qa/${q.slug}`, title: q.title, excerpt: plainText(q.question),
        category: cat ? { name: cat.name_bn, href: `/qa?category=${cat.slug}` } : null,
        author: "আলেম প্যানেল", publishedAt: q.published_at, readingMinutes: null, imageUrl: null, comments: 0, reactions: 0,
      };
    }),
    ...(as.data ?? []).map((a): FeedItem => {
      const cat = a.article_categories as { name_bn: string; slug: string } | null;
      const media = a.media as { public_url: string | null } | null;
      return {
        kind: "article", id: a.id, href: `/articles/${a.slug}`, title: a.title, excerpt: plainText(a.excerpt || a.body),
        category: cat ? { name: cat.name_bn, href: `/articles?category=${cat.slug}` } : null,
        author: a.author_name?.trim() || "যাদুল মুসলিম সম্পাদনা পরিষদ", publishedAt: a.published_at, readingMinutes: a.reading_minutes,
        imageUrl: media?.public_url ?? null, comments: 0, reactions: 0,
      };
    }),
  ]
    .sort((x, y) => (y.publishedAt ?? "").localeCompare(x.publishedAt ?? ""))
    .slice(0, limit);

  if (items.length) {
    const ph = items.map(() => "?").join(",");
    const ids = items.map((i) => i.id);
    const [c, r] = await db.d1.batch([
      db.d1.prepare(`SELECT target_id AS id, count(*) AS n FROM comments WHERE status = 'visible' AND target_id IN (${ph}) GROUP BY target_id`).bind(...ids),
      db.d1.prepare(`SELECT target_id AS id, count(*) AS n FROM post_reactions WHERE target_id IN (${ph}) GROUP BY target_id`).bind(...ids),
    ]);
    const map = (res: { results?: unknown[] }) => new Map(((res.results ?? []) as { id: string; n: number }[]).map((x) => [x.id, x.n]));
    const cm = map(c!), rm = map(r!);
    for (const it of items) {
      it.comments = cm.get(it.id) ?? 0;
      it.reactions = rm.get(it.id) ?? 0;
    }
  }
  return items;
}

/** Short, well-known ayahs for the "আজকের আয়াত" card; one per day, the same for everyone. */
const DAILY_AYAHS: [number, number][] = [
  [2, 152], [2, 153], [2, 186], [2, 286], [3, 139], [3, 200], [8, 46], [13, 28], [14, 7], [16, 128],
  [17, 80], [20, 114], [29, 69], [39, 53], [40, 60], [49, 13], [65, 3], [94, 5], [94, 6], [2, 45],
  [3, 8], [3, 159], [7, 23], [21, 87], [25, 74], [33, 41], [51, 56], [57, 4], [59, 18], [64, 16],
];

export async function getDailyAyah(date = new Date()) {
  const day = Math.floor(date.getTime() / 86_400_000);
  const [surah, ayah] = DAILY_AYAHS[day % DAILY_AYAHS.length]!;
  const db = await getDb();
  const [{ data: a }, { data: s }] = await Promise.all([
    db.from("quran_ayahs").select("surah, ayah, text_ar, text_bn").eq("surah", surah).eq("ayah", ayah).maybeSingle(),
    db.from("quran_surahs").select("name_bn").eq("number", surah).maybeSingle(),
  ]);
  if (!a) return null;
  return {
    surah, ayah, surahName: s?.name_bn ?? "",
    textAr: a.text_ar,
    textBn: (a.text_bn ?? "").replace(/\s*\[[০-৯0-9]+\]/g, "").trim(),
  };
}

export interface DailyPick {
  title: string;
  arabic?: string | null;
  body: string;
  source: string;
  href: string;
}

export interface DailyAmal {
  ayah: DailyPick | null;
  hadith: DailyPick | null;
  dua: DailyPick | null;
  masala: DailyPick | null;
  article: DailyPick | null;
}

/** "আজকের আমল": one ayah, hadith, du'a, masala and article per day, the same for everyone. */
async function dailyAmalFor(date: Date): Promise<DailyAmal> {
  const day = Math.floor((date.getTime() + 6 * 3_600_000) / 86_400_000); // changes at midnight in Dhaka
  const db = await getDb();
  const one = async <T,>(sql: string, ...args: unknown[]) => (await db.d1.prepare(sql).bind(...args).first<T>()) ?? null;
  type H = { id: number; title_bn: string; hadeeth_bn: string; hadeeth_ar: string | null; attribution_bn: string | null; grade_bn: string | null };
  const count = async (sql: string) => (await one<{ n: number }>(sql))?.n ?? 0;

  const [ayah, nh, nd, nq, na] = await Promise.all([
    getDailyAyah(date),
    count("SELECT count(*) AS n FROM hadiths"),
    count("SELECT count(*) AS n FROM hadith_category_map WHERE category_id = 313"),
    count("SELECT count(*) AS n FROM questions WHERE status = 'answered' AND is_public = 1"),
    count("SELECT count(*) AS n FROM articles WHERE status = 'published'"),
  ]);
  const [h, d, q, a] = await Promise.all([
    nh ? one<H>("SELECT id, title_bn, hadeeth_bn, hadeeth_ar, attribution_bn, grade_bn FROM hadiths ORDER BY id LIMIT 1 OFFSET ?", (day * 7) % nh) : null,
    nd ? one<H>("SELECT h.id, h.title_bn, h.hadeeth_bn, h.hadeeth_ar, h.attribution_bn, h.grade_bn FROM hadiths h JOIN hadith_category_map m ON m.hadith_id = h.id WHERE m.category_id = 313 ORDER BY h.id LIMIT 1 OFFSET ?", day % nd) : null,
    nq ? one<{ slug: string; title: string; answer: string | null; question: string }>("SELECT slug, title, answer, question FROM questions WHERE status = 'answered' AND is_public = 1 ORDER BY published_at LIMIT 1 OFFSET ?", day % nq) : null,
    na ? one<{ slug: string; title: string; excerpt: string | null; body: string | null; author_name: string | null }>("SELECT slug, title, excerpt, body, author_name FROM articles WHERE status = 'published' ORDER BY published_at LIMIT 1 OFFSET ?", day % na) : null,
  ]);
  const hadithPick = (x: H | null, base: string): DailyPick | null =>
    x && { title: x.title_bn, arabic: x.hadeeth_ar, body: plainText(x.hadeeth_bn, 420), source: [x.attribution_bn, x.grade_bn].filter(Boolean).join(" | "), href: `${base}${x.id}` };

  return {
    ayah: ayah && { title: `সূরা ${ayah.surahName}, আয়াত ${toBnDigits(ayah.ayah)}`, arabic: ayah.textAr, body: ayah.textBn, source: `সূরা ${ayah.surahName}`, href: `/quran/${ayah.surah}#a-${ayah.ayah}` },
    hadith: hadithPick(h, "/hadith/"),
    dua: hadithPick(d, "/hadith/"),
    masala: q && { title: q.title, body: plainText(q.answer || q.question, 360), source: "আলেম প্যানেল", href: `/qa/${q.slug}` },
    article: a && { title: a.title, body: plainText(a.excerpt || a.body, 300), source: a.author_name?.trim() || "যাদুল মুসলিম সম্পাদনা পরিষদ", href: `/articles/${a.slug}` },
  };
}

/** Counts for the home page figures (refreshed hourly from the cache). */
async function siteStats() {
  const db = await getDb();
  const { countBookHadiths, HADITH_BOOKS } = await import("@/lib/hadith-books");
  const one = async (sql: string) => (await db.d1.prepare(sql).first<{ n: number }>())?.n ?? 0;
  const [ayahs, surahs, topical, books, questions, articles, lectures] = await Promise.all([
    Promise.resolve(6236),
    Promise.resolve(114),
    one("SELECT count(*) AS n FROM hadiths"),
    countBookHadiths(),
    one("SELECT count(*) AS n FROM questions WHERE status = 'answered' AND is_public = 1"),
    one("SELECT count(*) AS n FROM articles WHERE status = 'published'"),
    one("SELECT count(*) AS n FROM lectures WHERE status = 'published'"),
  ]);
  return { ayahs, surahs, hadiths: books + topical, hadithBooks: HADITH_BOOKS.length, questions, articles, lectures };
}

const cachedAmal = longCache(async (day: number) => dailyAmalFor(new Date(day * 86_400_000 - 6 * 3_600_000 + 3_600_000)), "daily-amal", WEEK);
/** "আজকের আমল" for a date: worked out once per day and kept in the cache. */
export function getDailyAmal(date = new Date()): Promise<DailyAmal> {
  return cachedAmal(Math.floor((date.getTime() + 6 * 3_600_000) / 86_400_000));
}
/** Home page figures: recounted only when content is published or removed (and at most daily). */
export const getSiteStats = longCache(siteStats, "site-stats", DAY, CONTENT);

// Changeable content: read from the database once, then served from the cache
// until an editor changes something (contentChanged() clears the "content" tag).
export const getHomeFeed = longCache(getHomeFeedDb, "getHomeFeed", DAY, CONTENT);
