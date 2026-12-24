import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import { withRegionalCache } from "@opennextjs/cloudflare/overrides/incremental-cache/regional-cache";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";
import { withFilter } from "@opennextjs/cloudflare/overrides/tag-cache/tag-cache-filter";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";

/**
 * How the site is cached (so the database is read only when something changes):
 *
 * - Rendered pages and cached data live in R2, with a copy in Cloudflare's
 *   edge cache in each region (regional cache), so most visits never leave the edge.
 * - Fixed content (Quran, hadith, du'a, salat, seerah…) never changes between
 *   releases: those pages are built once and kept until the next deploy. Their
 *   paths are filtered out of the tag check below, so serving them reads nothing
 *   from D1 at all.
 * - Changeable content (Q&A, articles, lectures, books, comments, reactions,
 *   bookmarks) is cached until it changes: the code that changes it calls
 *   revalidatePath / revalidateTag, which records the change in the D1 tag
 *   table; the next visit sees that one row and fetches fresh data once.
 */
const FIXED_PATH = /^_N_T_\/(\(site\)\/)?(quran|hadith|dua|salat|hajj|sunnah|seerah|biography|names|privacy|terms|mirath|qibla|tasbih|zakat|quiz|prayer-times)(\/|$)/;
const ROOT_LAYOUT = /^_N_T_\/(\(site\)\/)?layout$/;

export default defineCloudflareConfig({
  incrementalCache: withRegionalCache(r2IncrementalCache, { mode: "long-lived" }),
  tagCache: withFilter({
    tagCache: d1NextTagCache,
    filterFn: (t) => {
      const tag = typeof t === "string" ? t : t.tag;
      return !FIXED_PATH.test(tag) && !ROOT_LAYOUT.test(tag);
    },
  }),
  queue: memoryQueue,
  enableCacheInterception: true,
});
