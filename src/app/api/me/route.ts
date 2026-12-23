import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Who is signed in – read by the header so public pages stay cacheable. */
export async function GET() {
  const user = await getSessionUser().catch(() => null);
  const headers = { "Cache-Control": "private, no-store" };
  if (!user) return NextResponse.json({ status: "anonymous" }, { headers });
  const row = await (await getDb()).d1
    .prepare("SELECT m.public_url AS avatarUrl FROM profiles p LEFT JOIN media m ON m.id = p.avatar_media_id WHERE p.id = ?")
    .bind(user.id)
    .first<{ avatarUrl: string | null }>();
  return NextResponse.json(
    { status: "signed-in", email: user.email, name: user.displayName ?? user.email?.split("@")[0], avatarUrl: row?.avatarUrl ?? null, role: user.actualRole },
    { headers },
  );
}
