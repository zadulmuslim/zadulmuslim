// Worker entry: OpenNext's request handler plus the daily cron (replaces Vercel Cron).
// @ts-expect-error generated at build time by `opennextjs-cloudflare build`
import { default as handler } from "./.open-next/worker.js";

interface Env { CRON_SECRET?: string; NEXT_PUBLIC_SITE_URL?: string }
interface Ctx { waitUntil(p: Promise<unknown>): void; passThroughOnException(): void }

export default {
  fetch(request: Request, env: Env, ctx: Ctx) {
    // One canonical host: zadulmuslim.org → www.zadulmuslim.org
    const url = new URL(request.url);
    if (url.hostname === "zadulmuslim.org") {
      url.hostname = "www.zadulmuslim.org";
      return Response.redirect(url.toString(), 301);
    }
    return handler.fetch(request, env, ctx);
  },
  async scheduled(_event: unknown, env: Env, ctx: Ctx) {
    const base = env.NEXT_PUBLIC_SITE_URL ?? "https://www.zadulmuslim.org";
    const req = new Request(`${base}/api/cron/cleanup-media`, { headers: { authorization: `Bearer ${env.CRON_SECRET ?? ""}` } });
    ctx.waitUntil(handler.fetch(req, env, ctx));
  },
};
