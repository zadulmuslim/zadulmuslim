import { NextResponse, type NextRequest } from "next/server";
import { fetchTranslation, TRANSLATIONS } from "@/lib/quran-remote";

/** GET /api/quran/translation?id=161&s=2 – every ayah of a surah in another translation (cached). */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const id = Number(p.get("id")), s = Number(p.get("s"));
  if (!TRANSLATIONS.some((t) => t.id === id && id !== 0) || !(s >= 1 && s <= 114)) return NextResponse.json({ error: "bad request" }, { status: 400 });
  try {
    const verses = await fetchTranslation(id, s);
    if (!verses) return NextResponse.json({ verses: null }, { status: 404 });
    return NextResponse.json({ verses }, { headers: { "Cache-Control": "public, s-maxage=2592000, stale-while-revalidate=86400" } });
  } catch {
    return NextResponse.json({ verses: null }, { status: 502 });
  }
}
