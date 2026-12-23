// Worker entry: OpenNext's request handler plus the daily cron (replaces Vercel Cron).
// @ts-expect-error generated at build time by `opennextjs-cloudflare build`
import { default as handler } from "./.open-next/worker.js";

interface Env { CRON_SECRET?: string; NEXT_PUBLIC_SITE_URL?: string }
interface Ctx { waitUntil(p: Promise<unknown>): void; passThroughOnException(): void }

export default {
  fetch: handler.fetch,
  async scheduled(_event: unknown, env: Env, ctx: Ctx) {
    const base = env.NEXT_PUBLIC_SITE_URL ?? "https://www.zadulmuslim.org";
    const req = new Request(`${base}/api/cron/cleanup-media`, { headers: { authorization: `Bearer ${env.CRON_SECRET ?? ""}` } });
    ctx.waitUntil(handler.fetch(req, env, ctx));
  },
};
