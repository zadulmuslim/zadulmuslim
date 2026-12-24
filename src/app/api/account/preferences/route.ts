import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "private, no-store" };

const prefsSchema = z.object({
  k: z.number().min(0.8).max(1.6),
  font: z.enum(["amiri", "naskh", "uthmani"]),
  tr: z.boolean(),
  pr: z.boolean(),
  ar: z.boolean(),
  voice: z.enum(["male", "female"]).catch("male"),
  rate: z.number().min(0.7).max(1.5),
  reciter: z.string().regex(/^[\w.-]{3,60}$/),
  textK: z.number().min(0.85).max(1.4),
  bnFont: z.enum(["serif", "sans", "hind"]),
  arVoice: z.string().max(160),
  bnVoice: z.string().max(160),
}).partial();

/** GET – the signed-in reader's saved preferences (null when signed out or never saved). */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ signedIn: false, prefs: null }, { headers: noStore });
  const db = await getDb();
  const row = await db.d1.prepare("SELECT prefs FROM user_settings WHERE user_id = ?").bind(user.id).first<{ prefs: string }>();
  let prefs: unknown = null;
  try { prefs = row ? prefsSchema.parse(JSON.parse(row.prefs)) : null; } catch { prefs = null; }
  return NextResponse.json({ signedIn: true, prefs }, { headers: noStore });
}

/** POST { ...prefs } – save them to the account. */
export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "সেটিং অ্যাকাউন্টে রাখতে লগইন করুন।" }, { status: 401 });
  const parsed = prefsSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "অনুরোধটি সঠিক নয়।" }, { status: 400 });
  const db = await getDb();
  await db.d1.prepare("INSERT INTO user_settings (user_id, prefs, updated_at) VALUES (?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) ON CONFLICT (user_id) DO UPDATE SET prefs = excluded.prefs, updated_at = excluded.updated_at").bind(user.id, JSON.stringify(parsed.data)).run();
  return NextResponse.json({ ok: true }, { headers: noStore });
}
