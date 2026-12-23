import { NextResponse, type NextRequest } from "next/server";
import { getStream, verifySignedGet } from "@/lib/storage/r2";

export const dynamic = "force-dynamic";

/** Streams a private object for a short-lived signed link. */
export async function GET(request: NextRequest) {
  const p = verifySignedGet(request.nextUrl.searchParams);
  if (!p) return NextResponse.json({ error: "লিংকের মেয়াদ শেষ বা সঠিক নয়।" }, { status: 403 });
  const obj = await getStream(p.b, p.k);
  if (!obj) return NextResponse.json({ error: "ফাইলটি পাওয়া যায়নি।" }, { status: 404 });
  const headers = new Headers({ "Cache-Control": "private, no-store", "Content-Length": String(obj.size) });
  if (obj.httpMetadata?.contentType) headers.set("Content-Type", obj.httpMetadata.contentType);
  if (p.d) headers.set("Content-Disposition", p.d);
  return new NextResponse(obj.body, { headers });
}
