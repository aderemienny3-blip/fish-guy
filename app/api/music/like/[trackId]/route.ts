import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { allow } from "@/lib/rate-limit";
import { MUSIC_SESSION_COOKIE, createSessionToken, hashToken, sessionCookie } from "@/lib/music/session";

export const runtime = "nodejs";

/** Like or unlike a track. One like per browser per track; no account needed. */
export async function POST(request: Request, { params }: { params: Promise<{ trackId: string }> }) {
  const { trackId } = await params;
  if (!(await allow("like", 60, 3600))) return NextResponse.json({ error: "Too many taps. Try again later." }, { status: 429 });
  const track = await db.track.findFirst({ where: { id: trackId, isPublished: true }, select: { id: true } });
  if (!track) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const existing = (await cookies()).get(MUSIC_SESSION_COOKIE)?.value;
  const token = existing || createSessionToken();
  const sessionHash = hashToken(token);

  const gone = await db.trackLike.deleteMany({ where: { trackId: track.id, sessionHash } });
  let liked = false;
  if (gone.count === 0) {
    await db.trackLike.createMany({ data: { trackId: track.id, sessionHash }, skipDuplicates: true });
    liked = true;
  }
  const count = await db.trackLike.count({ where: { trackId: track.id } });
  const res = NextResponse.json({ liked, count });
  if (!existing) {
    const c = sessionCookie(request, token);
    res.cookies.set(c.name, c.value, c.options);
  }
  return res;
}
