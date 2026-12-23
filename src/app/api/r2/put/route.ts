import { NextResponse, type NextRequest } from "next/server";
import { putStream, verifySignedPut } from "@/lib/storage/r2";

export const dynamic = "force-dynamic";

/** Receives a browser upload for a signed key and streams it into R2. */
export async function PUT(request: NextRequest) {
  const p = verifySignedPut(request.nextUrl.searchParams);
  if (!p) return NextResponse.json({ error: "লিংকের মেয়াদ শেষ বা সঠিক নয়।" }, { status: 403 });
  const length = Number(request.headers.get("content-length"));
  if (length !== p.l) return NextResponse.json({ error: "ফাইলের আকার মিলছে না।" }, { status: 400 });
  if ((request.headers.get("content-type") ?? "").split(";")[0] !== p.t) return NextResponse.json({ error: "ফাইলের ধরন মিলছে না।" }, { status: 400 });
  if (!request.body) return NextResponse.json({ error: "ফাইল পাওয়া যায়নি।" }, { status: 400 });
  await putStream(p, request.body);
  return new NextResponse(null, { status: 200 });
}
