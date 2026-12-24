// Seeds the hadith collections (Bengali + Arabic, from the open fawazahmed0/hadith-api data)
// into the HADITH_DB database. Runs in Cloudflare Workers Builds (WORKERS_CI) and only when
// the stored seed version differs, so normal builds skip it. Locally:
//   HADITH_SRC=/path/to/editions node scripts/hadith/seed.mjs --local
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const SEED_VERSION = "1";
const here = dirname(fileURLToPath(import.meta.url));
const local = process.argv.includes("--local");
if (!local && !process.env.WORKERS_CI) {
  console.log("hadith-seed: not in Workers Builds, skipping");
  process.exit(0);
}
const target = local ? "--local" : "--remote";
const wrangler = (args) => execFileSync("npx", ["wrangler", "d1", ...args], { encoding: "utf8", env: { ...process.env, CI: "true" }, maxBuffer: 1 << 26 });

/**
 * The stored seed version, null when the database is reachable but not seeded,
 * or undefined when it could not be read (daily limit, outage). Reseeding
 * rewrites every hadith (hundreds of thousands of row writes), so it must only
 * happen when we know for certain the data is missing or older.
 */
function seededVersion() {
  try {
    const out = wrangler(["execute", "HADITH_DB", target, "--json", "--command", "SELECT value FROM hb_meta WHERE key = 'seed_version'"]);
    return JSON.parse(out)[0]?.results?.[0]?.value ?? null;
  } catch (e) {
    const msg = String(e?.stdout ?? "") + String(e?.stderr ?? "") + String(e?.message ?? "");
    if (/no such table/i.test(msg)) return null;
    return undefined;
  }
}
const have = seededVersion();
if (have === undefined && !process.argv.includes("--force")) {
  console.log("hadith-seed: could not read the seed version (database unavailable?), skipping – never reseed blindly");
  process.exit(0);
}
if (have === SEED_VERSION && !process.argv.includes("--force")) {
  console.log(`hadith-seed: version ${SEED_VERSION} already seeded`);
  process.exit(0);
}

const books = JSON.parse(readFileSync(join(here, "books.json"), "utf8"));
const chaptersBn = JSON.parse(readFileSync(join(here, "chapters-bn.json"), "utf8"));
const SOURCES = [
  (f) => `https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/${f}`,
  (f) => `https://raw.githubusercontent.com/fawazahmed0/hadith-api/1/editions/${f}`,
];
async function edition(name) {
  const file = `${name}.min.json`;
  if (process.env.HADITH_SRC) return JSON.parse(readFileSync(join(process.env.HADITH_SRC, file), "utf8"));
  for (const url of SOURCES) {
    try {
      const res = await fetch(url(file));
      if (res.ok) return await res.json();
    } catch {}
  }
  throw new Error(`hadith-seed: could not download ${file}`);
}

const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const clean = (t) => String(t ?? "").replace(/\u00ad/g, "").replace(/^[\s।,.:;–-]+/, "").replace(/\s+/g, " ").trim();
const out = join(process.cwd(), ".hadith-seed");
mkdirSync(out, { recursive: true });

let id = 0;
try {
for (const [ord, b] of books.entries()) {
  const [bn, ar] = await Promise.all([edition(`ben-${b.slug}`), edition(`ara-${b.slug}`)]);
  const arByNum = new Map(ar.hadiths.map((h) => [Number(h.hadithnumber), h.text]));
  const sections = bn.metadata.sections, details = bn.metadata.section_details ?? {};
  const counts = new Map();
  const rows = [];
  for (const h of bn.hadiths) {
    const num = Number(h.hadithnumber);
    const textAr = clean(arByNum.get(num));
    const textBn = clean(h.text);
    if (!textBn && !textAr) continue;
    let chapter = Number(h.reference?.book ?? 0);
    // Some entries (e.g. Bukhari 402.2) carry no chapter; place them by the chapter's number range.
    if (chapter === 0 && !sections[0]) {
      const whole = Math.floor(num);
      const hit = Object.entries(details).find(([k, d]) => Number(k) > 0 && d.hadithnumber_first <= whole && whole <= d.hadithnumber_last);
      if (hit) chapter = Number(hit[0]);
    }
    counts.set(chapter, (counts.get(chapter) ?? 0) + 1);
    rows.push(`(${++id},${q(b.slug)},${num},${h.arabicnumber != null ? Number(h.arabicnumber) : "NULL"},${chapter},${q(textBn)},${q(textAr)},${q(JSON.stringify(h.grades ?? []))})`);
  }
  const chapterRows = Object.keys(sections)
    .map(Number)
    .filter((n) => counts.get(n))
    .map((n) => {
      const d = details[n] ?? {};
      const nameBn = chaptersBn[b.slug]?.[n] || (n === 0 ? "ভূমিকা" : sections[n]);
      return `(${q(b.slug)},${n},${q(nameBn)},${q(sections[n] || "")},${d.hadithnumber_first ?? "NULL"},${d.hadithnumber_last ?? "NULL"},${counts.get(n)})`;
    });
  let sql = `DELETE FROM hb_hadiths WHERE book = ${q(b.slug)};\nDELETE FROM hb_chapters WHERE book = ${q(b.slug)};\nDELETE FROM hb_books WHERE slug = ${q(b.slug)};\n`;
  sql += `INSERT INTO hb_books (slug, ord, name_bn, name_ar, title_bn, author_bn, about_bn, hadith_count, chapter_count) VALUES (${q(b.slug)},${ord + 1},${q(b.name_bn)},${q(b.name_ar)},${q(b.title_bn)},${q(b.author_bn)},${q(b.about_bn)},${rows.length},${chapterRows.length});\n`;
  sql += `INSERT INTO hb_chapters (book, num, name_bn, name_en, first, last, count) VALUES\n${chapterRows.join(",\n")};\n`;
  // D1 caps one statement at 100 KB, so batch rows by size.
  const head = "INSERT INTO hb_hadiths (id, book, num, ar_num, chapter, text_bn, text_ar, grades) VALUES\n";
  let batch = [], size = 0;
  const flush = () => { if (batch.length) sql += head + batch.join(",\n") + ";\n"; batch = []; size = 0; };
  for (const r of rows) {
    const bytes = Buffer.byteLength(r);
    if (size + bytes > 80_000) flush();
    batch.push(r); size += bytes;
  }
  flush();
  const file = join(out, `${b.slug}.sql`);
  writeFileSync(file, sql);
  console.log(`hadith-seed: ${b.slug}: ${rows.length} hadiths, ${chapterRows.length} chapters`);
  wrangler(["execute", "HADITH_DB", target, "--yes", "--file", file]);
}
writeFileSync(join(out, "zz-finish.sql"), `INSERT INTO hb_fts (hb_fts) VALUES ('rebuild');\nINSERT OR REPLACE INTO hb_meta (key, value) VALUES ('seed_version', ${q(SEED_VERSION)});\n`);
wrangler(["execute", "HADITH_DB", target, "--yes", "--file", join(out, "zz-finish.sql")]);
console.log("hadith-seed: done");
} catch (err) {
  // Never block a deploy: the next build retries, since the seed version is only stored at the end.
  console.error("hadith-seed: failed, will retry on the next build", err?.message ?? err);
}
