import Link from "next/link";
import { db } from "@/lib/db";
import { MANAGERS, requireAdmin } from "@/lib/admin/auth";
import { fmtDateTime } from "@/lib/admin/format";
import { broadcastRecipients } from "@/lib/broadcast";
import { whatsappConfigured } from "@/lib/whatsapp";
import { Banner, Empty, PageHeader, btn, btnGhost, card } from "@/components/admin/ui";
import { announceTrack } from "./actions";

export const dynamic = "force-dynamic";

export default async function Announce({ searchParams }: { searchParams: Promise<{ sent?: string; failed?: string; left?: string; error?: string }> }) {
  await requireAdmin(MANAGERS);
  const q = await searchParams;
  const [tracks, who] = await Promise.all([
    db.track.findMany({ where: { isPublished: true }, orderBy: { createdAt: "desc" }, take: 20, select: { id: true, title: true, createdAt: true, announcedAt: true, artist: { select: { name: true } } } }),
    broadcastRecipients(null),
  ]);
  return (
    <>
      <PageHeader title="Announce a new track" subtitle={`One WhatsApp message to customers who agreed to offers (${who.consenting} people). Nobody who said STOP is ever included.`}
        actions={<Link href="/admin/music" className={btnGhost}>Back to music</Link>} />
      {q.sent && <Banner kind="ok">Sent to {q.sent}{Number(q.failed) > 0 ? `, ${q.failed} failed (see the message log)` : ""}.{Number(q.left) > 0 ? ` ${q.left} more are waiting: press the button again to send to them.` : ""}</Banner>}
      {q.error && <Banner>{q.error}</Banner>}
      {!whatsappConfigured() && <Banner>WhatsApp is not set up yet, so announcements cannot be sent.</Banner>}
      {tracks.length === 0 ? <Empty title="No published tracks" hint="Publish a track first, then announce it here." /> : (
        <div className="space-y-3">
          {tracks.map((t) => (
            <form key={t.id} action={announceTrack} className={`${card} flex flex-wrap items-center justify-between gap-3 p-4`}>
              <input type="hidden" name="trackId" value={t.id} />
              <div>
                <p className="font-medium">{t.title} <span className="text-[#9A9585]">by {t.artist.name}</span></p>
                <p className="text-xs text-[#9A9585]">{t.announcedAt ? `Announced ${fmtDateTime(t.announcedAt)}` : "Not announced yet"}</p>
              </div>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-xs"><input type="checkbox" name="confirm" value="yes" /> Send now</label>
                <button className={btn}>{t.announcedAt ? "Send to the rest" : "Announce"}</button>
              </div>
            </form>
          ))}
        </div>
      )}
    </>
  );
}
