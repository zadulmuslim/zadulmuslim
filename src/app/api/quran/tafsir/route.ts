import { NextResponse, type NextRequest } from "next/server";
import { cleanTafsirHtml, fetchTafsir, TAFSIRS } from "@/lib/quran-remote";

/** GET /api/quran/tafsir?id=165&s=2&a=255 – Bengali tafsir of one ayah (cached). */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const id = Number(p.get("id")), s = Number(p.get("s")), a = Number(p.get("a"));
  if (!TAFSIRS.some((t) => t.id === id) || !(s >= 1 && s <= 114) || !(a >= 1 && a <= 286)) return NextResponse.json({ error: "bad request" }, { status: 400 });
  try {
    const html = await fetchTafsir(id, s, a);
    if (!html) return NextResponse.json({ html: null }, { status: 404 });
    return NextResponse.json({ html: cleanTafsirHtml(html) }, { headers: { "Cache-Control": "public, s-maxage=2592000, stale-while-revalidate=86400" } });
  } catch {
    return NextResponse.json({ html: null }, { status: 502 });
  }
}
