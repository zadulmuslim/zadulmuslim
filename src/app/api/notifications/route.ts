import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export interface SiteNotice { kind: "qa" | "article" | "lecture"; title: string; href: string; at: string }

/** GET /api/notifications – the latest public publications, shown in the header bell. */
export async function GET() {
  const db = await getDb();
  const { results } = await db.d1
    .prepare(
      `SELECT * FROM (
         SELECT 'qa' AS kind, title, '/qa/' || slug AS href, published_at AS at FROM questions WHERE status = 'answered' AND is_public = 1 AND published_at IS NOT NULL
         UNION ALL SELECT 'article', title, '/articles/' || slug, published_at FROM articles WHERE status = 'published' AND published_at IS NOT NULL
         UNION ALL SELECT 'lecture', title, '/lectures/' || slug, published_at FROM lectures WHERE status = 'published' AND published_at IS NOT NULL
       ) ORDER BY at DESC LIMIT 12`,
    )
    .all<SiteNotice>();
  return NextResponse.json({ items: results ?? [] }, { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=600" } });
}
