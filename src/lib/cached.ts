import "server-only";
import { unstable_cache } from "next/cache";

/**
 * Keeps a database read in the site's data cache (R2) so it runs once per
 * period instead of once per page view. D1's free plan allows 5 million rows
 * read a day; counts and fixed lists read every row of a table, so they must
 * never run per request.
 */
export const HOUR = 3600;
export const DAY = 86400;
export const WEEK = 7 * DAY;
export function longCache<A extends unknown[], R>(fn: (...args: A) => Promise<R>, key: string, seconds: number, tags: string[] = []) {
  return unstable_cache(fn, [key], { revalidate: seconds, tags });
}
