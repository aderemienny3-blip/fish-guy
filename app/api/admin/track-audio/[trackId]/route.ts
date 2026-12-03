import { get } from "@vercel/blob";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAdmin } from "@/lib/admin/auth";

export const runtime = "nodejs";

// Lets staff listen to a track before it is published. ?kind=preview plays the 30-second clip.
export async function GET(request: Request, { params }: { params: Promise<{ trackId: string }> }) {
  const admin = await getAdmin();
  if (!admin || (admin.role !== "OWNER" && admin.role !== "MANAGER")) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  const { trackId } = await params;
  const track = await db.track.findUnique({ where: { id: trackId }, select: { mp3Path: true, previewPath: true } });
  const kind = new URL(request.url).searchParams.get("kind");
  const path = kind === "preview" ? track?.previewPath : track?.mp3Path;
  if (!path) return NextResponse.json({ error: "No audio." }, { status: 404 });
  try {
    const range = request.headers.get("range");
    const result = await get(path, { access: "private", headers: range ? { range } : undefined });
    if (!result || !result.stream) return NextResponse.json({ error: "No audio." }, { status: 404 });
    const headers = new Headers({ "Content-Type": result.blob.contentType || "audio/mpeg", "Accept-Ranges": "bytes", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" });
    for (const h of ["content-range", "content-length"]) {
      const v = result.headers.get(h);
      if (v) headers.set(h, v);
    }
    return new NextResponse(result.stream, { status: headers.has("content-range") ? 206 : 200, headers });
  } catch {
    return NextResponse.json({ error: "Audio is temporarily unavailable." }, { status: 503 });
  }
}
