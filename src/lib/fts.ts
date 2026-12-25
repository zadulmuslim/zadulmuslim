import { bnSearchVariants } from "@/lib/format";

/**
 * Builds an FTS5 MATCH expression from what a reader typed: every word must
 * appear, each as a prefix ("নামাজ" finds নামাজের, নামাজী), in either Unicode
 * form of য়/ড়/ঢ়. Returns null when nothing searchable is left.
 *
 * Used with quran_fts, hadiths_fts and hb_fts, which index only the matching
 * rows, so a search reads a handful of rows instead of the whole table.
 */
export function ftsMatch(q: string): string | null {
  const terms = q
    .normalize("NFC")
    .replace(/["'*^(){}:+\-|।,.;!?%\\]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1)
    .slice(0, 8);
  if (!terms.length) return null;
  return terms
    .map((t) => {
      const vs = bnSearchVariants(t).map((v) => `"${v}"*`);
      return vs.length > 1 ? `(${vs.join(" OR ")})` : vs[0];
    })
    .join(" AND ");
}
