import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { clientIp, rateLimit } from "@/lib/auth/core";
import { getDb } from "@/lib/db";
import { REPORT_REASONS, REPORT_TARGETS } from "@/config/reports";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "private, no-store" };
const err = (message: string, status = 400) => NextResponse.json({ error: message }, { status, headers: noStore });

const schema = z.object({
  type: z.string().refine((t) => t in REPORT_TARGETS),
  id: z.string().max(64).optional(),
  page: z.string().startsWith("/").max(300),
  title: z.string().max(200).optional(),
  reason: z.enum(REPORT_REASONS.map((r) => r.value) as [string, ...string[]]),
  details: z.string().trim().max(1500).optional(),
});

/** POST – a reader reports a problem on a page. Works signed in or not; rate limited. */
export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return err("অনুরোধটি সঠিক নয়।");
  const r = parsed.data;
  if (r.reason === "other" && !r.details) return err("সমস্যাটি সংক্ষেপে লিখুন।");
  const user = await getSessionUser();
  const who = user ? `u:${user.id}` : `ip:${await clientIp()}`;
  if (!(await rateLimit(`report:${who}`, user ? 20 : 5, 3600))) return err("এক ঘণ্টায় অনেক রিপোর্ট পাঠিয়েছেন। একটু পরে আবার চেষ্টা করুন।", 429);
  const db = await getDb();
  await db.d1.prepare("INSERT INTO content_reports (id, target_type, target_id, page_url, page_title, reason, details, reporter_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(crypto.randomUUID(), r.type, r.id ?? null, r.page, r.title ?? null, r.reason, r.details || null, user?.id ?? null).run();
  revalidatePath("/admin", "layout");
  return NextResponse.json({ ok: true }, { headers: noStore });
}
