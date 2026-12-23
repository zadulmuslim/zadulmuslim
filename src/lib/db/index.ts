import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { Db } from "./query";
import type { D1Database } from "./types-d1";

export type { DbResult, DbError } from "./query";
export { Db } from "./query";

interface Env { DB?: D1Database }

/**
 * The app's database (Cloudflare D1). Async so it also works while pages are
 * rendered for the cache, not only inside requests.
 */
export async function getDb(): Promise<Db> {
  const { env } = await getCloudflareContext({ async: true });
  const d1 = (env as Env).DB;
  if (!d1) throw new Error("D1 binding \"DB\" is not configured");
  return new Db(d1);
}
