import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";

/**
 * Database reads kept in the site's data cache (R2 + the regional edge cache).
 * D1's free plan allows 5 million rows read a day, so nothing that lists or
 * counts may run per page view:
 *
 * - fixed content (Quran, hadith, du'a…) is cached for long periods and is
 *   rebuilt only after a release;
 * - changeable content carries a tag and stays cached until the code that
 *   changes it clears that tag (contentChanged(), threadChanged()…), so the
 *   database is read once after each change instead of on every visit.
 */
export const HOUR = 3600;
export const DAY = 86400;
export const WEEK = 7 * DAY;

/** Tag for everything editors publish (Q&A, articles, lectures, books, categories). */
export const CONTENT = ["content"];

export function longCache<A extends unknown[], R>(fn: (...args: A) => Promise<R>, key: string, seconds: number | false, tags: string[] = []) {
  return unstable_cache(fn, [key], { revalidate: seconds, tags });
}

/** Clears a tag now: the next visit reads the database once and refills the cache. */
export function clearTag(tag: string) {
  try { revalidateTag(tag, { expire: 0 }); } catch (e) { console.error("[cache] clear", tag, e); }
}

/** Call after an editor publishes, edits or removes content. */
export const contentChanged = () => clearTag("content");

/** Tag of one post's public discussion (comments, comment likes, reactions). */
export const threadTag = (type: string, id: string) => `thread:${type}:${id}`;
/** Tag of one reader's own data (bookmarks, preferences…). */
export const userTag = (userId: string) => `user:${userId}`;
