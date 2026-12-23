import "server-only";
import { getDb } from "@/lib/db";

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
export async function getHomeFeed(limit = 14): Promise<FeedItem[]> {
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
