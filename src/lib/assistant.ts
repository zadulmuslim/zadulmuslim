import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { search, type SearchType } from "@/lib/search";
import { getArticleBySlug, getQuestionBySlug } from "@/lib/content";
import { getHadith } from "@/lib/hadith";
import { getBook, getBookHadith } from "@/lib/hadith-books";
import { getSurahs } from "@/lib/quran";

/**
 * "যাদুল সহকারী": answers readers from the site's own content first.
 * 1. a small planning call turns the question into short search keywords,
 * 2. the site is searched (Quran, hadith books, topical hadith, Q&A, articles,
 *    pages) and the page the reader is on is read,
 * 3. the answer is written from those sources only, with links.
 * Runs on Workers AI's free daily allocation; a daily cap keeps it there.
 */
export const MODEL = "@cf/zai-org/glm-4.7-flash";
export type ChatMsg = { role: "user" | "assistant"; content: string };
export interface Source { n: number; title: string; href: string; kind: string; text: string }

type Ai = { run: (model: string, input: unknown) => Promise<unknown> };
export async function ai(): Promise<Ai | null> {
  const { env } = await getCloudflareContext({ async: true });
  return ((env as { AI?: Ai }).AI) ?? null;
}

const SITE_MAP = `সাইটের বিভাগ (প্রয়োজনে লিংক দিন):
- কুরআন: /quran (সূরা: /quran/নম্বর, আয়াত: /quran/২#a-২৫৫)
- হাদীসের কিতাব: /hadith ; বিষয়ভিত্তিক হাদীস: /hadith?tab=topics ; দু'আ ও যিকির: /dua
- প্রশ্নোত্তর: /qa ; নতুন প্রশ্ন (আলেমদের কাছে): /ask ; প্রবন্ধ: /articles
- নামাজ শিক্ষা: /salat ; দৈনন্দিন সুন্নাহ: /sunnah ; হজ্জ ও উমরা: /hajj
- নামাজের সময়সূচি, সাহরি-ইফতার: /prayer-times ; কিবলা: /qibla
- যাকাত ও ফিতরা ক্যালকুলেটর: /zakat ; মিরাছ (উত্তরাধিকার): /mirath ; তাসবীহ: /tasbih
- সীরাত: /seerah ; জীবনী: /biography ; ইসলামিক নাম: /names ; কুইজ: /quiz
- অডিও-ভিডিও: /lectures ; লাইব্রেরি: /library ; আমার সংগ্রহ (বুকমার্ক): /account/bookmarks ; সেটিং: /account/settings`;

const strip = (s: string) => s.replace(/<think>[\s\S]*?<\/think>/g, "").replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/[#*_`>|]/g, "").replace(/\s+/g, " ").trim();

/** Text of the model's reply, whatever shape the model returns. */
export function replyText(out: unknown): string {
  const o = out as { response?: unknown; choices?: { message?: { content?: string } }[]; result?: { response?: string } };
  const r = o?.response ?? o?.choices?.[0]?.message?.content ?? o?.result?.response ?? "";
  return typeof r === "string" ? r : JSON.stringify(r);
}

/** Short search keywords for the question (falls back to the question's longest words). */
async function plan(model: Ai, question: string, history: ChatMsg[]): Promise<string[]> {
  const last = history.slice(-4).map((m) => `${m.role === "user" ? "প্রশ্ন" : "উত্তর"}: ${m.content.slice(0, 300)}`).join("\n");
  try {
    const out = await model.run(MODEL, {
      messages: [
        { role: "system", content: "Extract 1 to 3 core search words from the question for a Bengali Islamic website search (keyword match, not semantic). Each item 1-2 Bengali words, the key nouns only (e.g. যাকাত, নিসাব, ওযু ভঙ্গ, ঘুমানোর দোয়া). Resolve pronouns from the conversation. Reply JSON only: {\"q\":[...]}" },
        { role: "user", content: `${last ? `আগের কথা:\n${last}\n\n` : ""}প্রশ্ন: ${question}` },
      ],
      max_tokens: 80,
      temperature: 0,
      chat_template_kwargs: { enable_thinking: false },
    });
    const m = replyText(out).match(/\{[\s\S]*\}/);
    const q = m ? (JSON.parse(m[0]) as { q?: unknown }).q : null;
    if (Array.isArray(q)) {
      const keys = q.filter((x): x is string => typeof x === "string" && x.trim().length > 1).slice(0, 3);
      // Also the first word of each phrase, since search matches text, not meaning.
      return [...new Set([...keys, ...keys.map((k) => k.trim().split(/\s+/)[0]!).filter((w) => w.length > 2)])].slice(0, 4);
    }
  } catch {}
  const words = question.replace(/[?।,!.;:'"()]/g, " ").split(/\s+/).filter((w) => w.length > 2);
  return [...new Set(words.sort((a, b) => b.length - a.length))].slice(0, 3);
}

const KIND: Partial<Record<SearchType, string>> = { quran: "কুরআন", kitab: "হাদীস", hadith: "হাদীস", qa: "প্রশ্নোত্তর", articles: "প্রবন্ধ" };

/** Full text for the strongest hits (answers and articles are short enough to read whole). */
async function expand(href: string): Promise<string | null> {
  const [, kind, a, b] = href.split("#")[0]!.split("/");
  try {
    if (kind === "qa" && a) { const q = await getQuestionBySlug(decodeURIComponent(a)); return q ? strip(`প্রশ্ন: ${q.question}\nউত্তর: ${q.answer ?? ""}`).slice(0, 2200) : null; }
    if (kind === "articles" && a) { const r = await getArticleBySlug(decodeURIComponent(a)); return r ? strip(r.body).slice(0, 2200) : null; }
    if (kind === "hadith" && a === "books") { const m = href.match(/^\/hadith\/books\/([a-z]+)\/(\d+(?:\.\d+)?)/); const r = m ? await getBookHadith(m[1]!, Number(m[2])) : null; return r ? strip(r.hadith.text_bn).slice(0, 2200) : null; }
    if (kind === "hadith" && a && /^\d+$/.test(a)) { const h = await getHadith(Number(a)); return h ? strip(`${h.hadeeth_bn}${h.attribution_bn ? ` (${h.attribution_bn})` : ""}${h.grade_bn ? ` – মান: ${h.grade_bn}` : ""}${h.explanation_bn ? `\nব্যাখ্যা: ${h.explanation_bn}` : ""}`).slice(0, 2200) : null; }
    void b;
  } catch {}
  return null;
}

/** What the reader is looking at, so "এই হাদীসটা বুঝিয়ে দিন" works. */
async function pageContext(path: string): Promise<Source | null> {
  const p = path.split(/[?#]/)[0]!;
  let m: RegExpMatchArray | null;
  try {
    if ((m = p.match(/^\/hadith\/books\/([a-z]+)\/(\d+(?:\.\d+)?)$/))) {
      const bk = getBook(m[1]!); const r = await getBookHadith(m[1]!, Number(m[2]));
      if (bk && r) return { n: 0, kind: "এই পাতা", title: `${bk.name_bn}, হাদীস ${m[2]}`, href: p, text: strip(r.hadith.text_bn).slice(0, 2500) };
    }
    if ((m = p.match(/^\/hadith\/(\d+)$/))) {
      const h = await getHadith(Number(m[1])); const t = await expand(p);
      if (h && t) return { n: 0, kind: "এই পাতা", title: h.title_bn, href: p, text: t };
    }
    if ((m = p.match(/^\/qa\/([^/]+)$/))) { const t = await expand(p); const q = await getQuestionBySlug(decodeURIComponent(m[1]!)); if (t && q) return { n: 0, kind: "এই পাতা", title: q.title, href: p, text: t }; }
    if ((m = p.match(/^\/articles\/([^/]+)$/))) { const t = await expand(p); const a = await getArticleBySlug(decodeURIComponent(m[1]!)); if (t && a) return { n: 0, kind: "এই পাতা", title: a.title, href: p, text: t }; }
    if ((m = p.match(/^\/quran\/(\d+)$/))) { const s = (await getSurahs()).find((x) => x.number === Number(m![1])); if (s) return { n: 0, kind: "এই পাতা", title: `সূরা ${s.name_bn}`, href: p, text: `পাঠক এখন সূরা ${s.name_bn} (${s.number}) পড়ছেন।` }; }
  } catch {}
  return null;
}

/** Sources for a question: the current page, page shortcuts and search hits across the site. */
export async function gather(model: Ai, question: string, history: ChatMsg[], path: string): Promise<Source[]> {
  const [keys, here] = await Promise.all([plan(model, question, history), pageContext(path)]);
  // The first keyword searches everything; the rest skip the Quran (a text scan) to keep database reads low.
  const results = await Promise.all(keys.slice(0, 3).map((k, i) => search(k, { types: i === 0 ? ["qa", "articles", "kitab", "hadith", "quran"] : ["qa", "articles", "kitab"], limit: 3 }).catch(() => null)));
  const seen = new Set<string>();
  const out: Source[] = [];
  if (here) { out.push(here); seen.add(here.href); }
  for (const r of results) {
    if (!r) continue;
    for (const s of r.shortcuts.slice(0, 2)) if (!seen.has(s.href)) { seen.add(s.href); out.push({ n: 0, kind: "পাতা", title: s.title, href: s.href, text: s.hint }); }
    for (const g of r.groups) for (const h of g.hits) {
      if (seen.has(h.href)) continue;
      seen.add(h.href);
      out.push({ n: 0, kind: KIND[g.type] ?? g.label, title: h.title, href: h.href, text: strip(h.snippet ?? "") });
    }
  }
  const picked = out.slice(0, 9);
  // Read the top Q&A / articles / hadith in full.
  await Promise.all(picked.slice(0, 4).map(async (s) => { if (s.kind !== "এই পাতা") { const t = await expand(s.href); if (t) s.text = t; } }));
  picked.forEach((s, i) => (s.n = i + 1));
  return picked;
}

export function systemPrompt(sources: Source[], user: string | null) {
  const src = sources.length
    ? sources.map((s) => `[${s.n}] (${s.kind}) ${s.title} – ${s.href}\n${s.text}`).join("\n\n")
    : "(এই প্রশ্নে সাইটে মিলে যাওয়া কিছু পাওয়া যায়নি)";
  return `তুমি "যাদুল সহকারী" – যাদুল মুসলিম (zadulmuslim.org) ওয়েবসাইটের সহকারী। সবসময় সহজ, শুদ্ধ বাংলায় উত্তর দাও।${user ? ` পাঠকের নাম ${user}।` : ""}

নিয়ম:
1. নিচের "সূত্র" থেকে উত্তর দাও। যে তথ্য সূত্রে আছে, বাক্যের শেষে [১], [২] এভাবে সূত্র নম্বর দাও (বাংলা অঙ্কে)।
2. কুরআনের আয়াত, হাদীসের নম্বর, কিতাবের নাম বা আলেমের বক্তব্য কখনো বানিয়ে বলবে না। সূত্রে না থাকলে নম্বর উল্লেখ করবে না।
3. সূত্রে উত্তর না থাকলে সাধারণ জ্ঞান থেকে সংক্ষেপে বলতে পারো, তবে স্পষ্ট লিখবে যে এটি সাইটের সূত্র থেকে নয়।
4. নির্দিষ্ট ব্যক্তিগত মাসআলা, তালাক, মিরাছের জটিল বণ্টন বা ফতোয়ার প্রশ্নে সংক্ষিপ্ত দিকনির্দেশনা দিয়ে আলেমের কাছে প্রশ্ন করতে বলো: [প্রশ্ন করুন](/ask)।
5. সাইটের কোনো ফিচার বা পাতার কথা এলে মার্কডাউন লিংক দাও, যেমন [নামাজের সময়সূচি](/prayer-times)।
6. উত্তর গুছিয়ে লেখো: ছোট অনুচ্ছেদ, দরকারে বুলেট। অপ্রয়োজনে লম্বা করবে না। শুরুতে সালাম বা ভূমিকা লাগবে না।
7. ইসলামের সাথে সম্পর্কহীন, অশালীন বা ক্ষতিকর অনুরোধে বিনয়ের সাথে অপারগতা জানাও।
8. "—" চিহ্ন ব্যবহার করবে না, দরকারে "–" দাও।

${SITE_MAP}

সূত্র:
${src}`;
}
