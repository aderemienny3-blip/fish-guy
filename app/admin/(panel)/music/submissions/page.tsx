import { db } from "@/lib/db";
import { MANAGERS, requireAdmin } from "@/lib/admin/auth";
import { fmtDateTime } from "@/lib/admin/format";
import { formatNaira } from "@/lib/money";
import { Banner, Empty, PageHeader, btn, btnGhost, card, input } from "@/components/admin/ui";
import { declineSubmission, publishSubmission } from "./actions";

export const dynamic = "force-dynamic";

export default async function Submissions({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireAdmin(MANAGERS);
  const q = await searchParams;
  const rows = await db.track.findMany({ where: { submittedByArtist: true, isPublished: false }, orderBy: { createdAt: "asc" }, include: { artist: { select: { name: true, email: true } } } });
  return (
    <>
      <PageHeader title="Artist uploads" subtitle="Tracks artists sent in. Listen, check the details, then publish or decline. Nothing is public until you publish." />
      {q.saved && <Banner kind="ok">Done.</Banner>}
      {q.error && <Banner>{q.error}</Banner>}
      {rows.length === 0 ? <Empty title="Nothing waiting" hint="When an artist uploads a track from their dashboard, it appears here." /> : (
        <div className="space-y-4">
          {rows.map((t) => (
            <article key={t.id} className={`${card} space-y-3 p-5`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-medium">{t.title} <span className="text-sm text-[#9A9585]">by {t.artist.name}</span></p>
                <p className="text-xs text-[#9A9585]">{fmtDateTime(t.createdAt)}</p>
              </div>
              <p className="text-xs text-[#9A9585]">
                {t.genre}{t.mood ? ` · ${t.mood}` : ""} · {Math.floor(t.durationSeconds / 60)}:{String(t.durationSeconds % 60).padStart(2, "0")} · {t.isFreeToStream ? "Free to stream" : formatNaira(t.priceKobo)}
                {t.isrc ? ` · ISRC ${t.isrc}` : ""}{t.copyrightOwner ? ` · © ${t.copyrightOwner}` : ""}{t.syncAvailable ? " · open to licensing" : ""} · rights confirmed by {t.rightsConfirmedBy ?? "unknown"}
              </p>
              <div className="space-y-1 text-sm">
                <p className="text-xs text-[#9A9585]">Full track</p>
                <audio controls preload="none" src={`/api/admin/track-audio/${t.id}`} className="w-full" />
                {t.previewPath && (<><p className="pt-1 text-xs text-[#9A9585]">30-second preview</p><audio controls preload="none" src={`/api/admin/track-audio/${t.id}?kind=preview`} className="w-full" /></>)}
              </div>
              <div className="flex flex-wrap items-end gap-2 border-t border-white/10 pt-3">
                <form action={publishSubmission}><input type="hidden" name="id" value={t.id} /><button className={btn} type="submit">Publish</button></form>
                <form action={declineSubmission} className="flex min-w-[14rem] flex-1 items-end gap-2">
                  <input type="hidden" name="id" value={t.id} />
                  <input name="reason" maxLength={400} placeholder="Reason, sent to the artist (optional)" className={`${input} flex-1`} />
                  <button className={btnGhost} type="submit">Decline</button>
                </form>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
