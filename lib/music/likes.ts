import { db } from "@/lib/db";

/** How many listeners liked a track, and whether this browser did. */
export async function likeState(trackId: string, sessionHash: string | null) {
  const [count, mine] = await Promise.all([
    db.trackLike.count({ where: { trackId } }),
    sessionHash ? db.trackLike.findUnique({ where: { trackId_sessionHash: { trackId, sessionHash } }, select: { id: true } }) : Promise.resolve(null),
  ]);
  return { count, liked: !!mine };
}

/** Track ids with at least one like, most liked first. Empty when nobody has liked anything yet. */
export async function mostLovedIds(limit = 12): Promise<string[]> {
  try {
    const rows = await db.trackLike.groupBy({ by: ["trackId"], _count: { _all: true }, orderBy: [{ _count: { trackId: "desc" } }], take: limit * 3 });
    return rows.map((r) => r.trackId);
  } catch (e) {
    console.error("most loved failed", e);
    return [];
  }
}
