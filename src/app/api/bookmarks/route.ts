import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { unstable_cache } from "next/cache";
import { getDb } from "@/lib/db";
import { clearTag, DAY, userTag } from "@/lib/cached";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "private, no-store" };
const KINDS = ["quran", "hadith", "name", "guide"] as const;
const REF = { quran: /^\d{1,3}:\d{1,3}$/, hadith: /^[a-z]{2,12}:\d{1,5}(\.\d{1,2})?$/, name: /^(boy|girl):[\u0980-\u09FF ]{1,30}$/, guide: /^[a-z]{2,12}:[a-z0-9-]{2,30}$/ } as const;
const MAX = 2000;

/** GET /api/bookmarks?kind=quran – the signed-in reader's bookmarks, newest first. */
export async function GET(req: NextRequest) {
  const kind = req.nextUrl.searchParams.get("kind") as (typeof KINDS)[number];
  if (!KINDS.includes(kind)) return NextResponse.json({ error: "invalid kind" }, { status: 400 });
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ signedIn: false, refs: [] }, { headers: noStore });
  // Kept in the cache per reader until they add or remove a bookmark.
  const refs = await unstable_cache(async () => {
    const db = await getDb();
    const { results } = await db.d1.prepare("SELECT ref FROM user_bookmarks WHERE user_id = ? AND kind = ? ORDER BY created_at DESC LIMIT ?").bind(user.id, kind, MAX).all<{ ref: string }>();
    return (results ?? []).map((r) => r.ref);
  }, ["bookmarks", user.id, kind], { revalidate: DAY, tags: [userTag(user.id)] })();
  return NextResponse.json({ signedIn: true, refs }, { headers: noStore });
}

const schema = z.object({
  kind: z.enum(KINDS),
  add: z.array(z.string().max(60)).max(500).default([]),
  remove: z.array(z.string().max(60)).max(500).default([]),
});

/** POST { kind, add: [...], remove: [...] } – change the reader's bookmarks. */
export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "বুকমার্ক সংরক্ষণ করতে লগইন করুন।" }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "অনুরোধটি সঠিক নয়।" }, { status: 400 });
  const { kind, add, remove } = parsed.data;
  const valid = (r: string) => REF[kind].test(r);
  const db = await getDb();
  const stmts = [
    ...add.filter(valid).map((r) => db.d1.prepare("INSERT OR IGNORE INTO user_bookmarks (user_id, kind, ref) VALUES (?, ?, ?)").bind(user.id, kind, r)),
    ...remove.filter(valid).map((r) => db.d1.prepare("DELETE FROM user_bookmarks WHERE user_id = ? AND kind = ? AND ref = ?").bind(user.id, kind, r)),
  ];
  if (stmts.length) {
    await db.d1.batch(stmts);
    clearTag(userTag(user.id));
  }
  return NextResponse.json({ ok: true }, { headers: noStore });
}
