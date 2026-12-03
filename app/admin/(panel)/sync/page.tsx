import Link from "next/link";
import { db } from "@/lib/db";
import { MANAGERS, requireAdmin } from "@/lib/admin/auth";
import { fmtDateTime, koboToInput } from "@/lib/admin/format";
import { formatNaira } from "@/lib/money";
import { Banner, Empty, PageHeader, btn, btnGhost, card, input } from "@/components/admin/ui";
import { SYNC_LABEL, SYNC_STATUS } from "@/lib/sync";
import { updateSync } from "./actions";

export const dynamic = "force-dynamic";

export default async function SyncAdmin({ searchParams }: { searchParams: Promise<{ saved?: string; all?: string; error?: string }> }) {
  await requireAdmin(MANAGERS);
  const q = await searchParams;
  const rows = await db.syncRequest.findMany({
    where: q.all ? {} : { status: { in: ["NEW", "QUOTED"] } },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { track: { select: { title: true, artist: { select: { name: true, email: true } } } } },
  });
  return (
    <>
      <PageHeader title="Licensing requests" subtitle="People who want to use a track in a video, advert or show. Agree the price with the artist first, reply by email, then record it here. Payment is arranged outside the site." actions={<Link href={q.all ? "/admin/sync" : "/admin/sync?all=1"} className={btnGhost}>{q.all ? "Open only" : "Show agreed and declined too"}</Link>} />
      {q.saved && <Banner kind="ok">Saved.</Banner>}
      {q.error && <Banner>{q.error}</Banner>}
      {rows.length === 0 ? <Empty title="No requests" hint="Requests from the licensing page appear here." /> : (
        <div className="space-y-4">
          {rows.map((r) => (
            <article key={r.id} className={`${card} space-y-3 p-5`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-medium">{r.track.title} <span className="text-sm text-[#9A9585]">by {r.track.artist.name}</span></p>
                <p className="text-xs text-[#9A9585]">{fmtDateTime(r.createdAt)}</p>
              </div>
              <p className="text-sm">{r.name}{r.company ? ` · ${r.company}` : ""} · <a className="underline" href={`mailto:${r.email}`}>{r.email}</a></p>
              <p className="text-xs text-[#9A9585]">{r.useType}{r.territory ? ` · ${r.territory}` : ""}{r.duration ? ` · ${r.duration}` : ""}{r.budgetKobo ? ` · budget ${formatNaira(r.budgetKobo)}` : ""}</p>
              <p className="whitespace-pre-wrap text-sm">{r.details}</p>
              <p className="text-xs text-[#9A9585]">Artist contact: {r.track.artist.email ?? "no email on file"}</p>
              <form action={updateSync} className="flex flex-wrap items-end gap-2 border-t border-white/10 pt-3">
                <input type="hidden" name="id" value={r.id} />
                <select name="status" defaultValue={r.status} className="rounded-md border border-white/15 bg-[#0A0A0A] px-3 py-2 text-sm">{SYNC_STATUS.map((s) => <option key={s} value={s}>{SYNC_LABEL[s]}</option>)}</select>
                <input name="quote" inputMode="decimal" defaultValue={r.quoteKobo ? koboToInput(r.quoteKobo) : ""} placeholder="Quote (naira)" className={`${input} w-36`} />
                <input name="note" defaultValue={r.note ?? ""} maxLength={600} placeholder="Note (artist agreed, split, follow-up)" className={`${input} min-w-[12rem] flex-1`} />
                <button type="submit" className={btn}>Save</button>
              </form>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
