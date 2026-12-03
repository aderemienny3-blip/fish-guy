import { db } from "@/lib/db";
import { MANAGERS, requireAdmin } from "@/lib/admin/auth";
import { fmtDateTime } from "@/lib/admin/format";
import { Banner, Empty, PageHeader, btn, btnGhost, card, input } from "@/components/admin/ui";
import { createInvite, deleteInvite } from "./actions";

export const dynamic = "force-dynamic";

export default async function Invites({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin(MANAGERS);
  const q = await searchParams;
  const site = process.env.NEXT_PUBLIC_SITE_URL || "";
  const rows = await db.artistInvite.findMany({ orderBy: { createdAt: "desc" }, take: 60, include: { artist: { select: { name: true } } } });
  return (
    <>
      <PageHeader title="Artist invite links" subtitle="One link per artist. They open it, add their name and email, confirm the code we email them, then upload. Each link works once." />
      {q.saved && <Banner kind="ok">Link created. Copy it from the list below.</Banner>}
      <form action={createInvite} className={`${card} mb-6 flex flex-wrap items-end gap-3 p-5`}>
        <div className="min-w-[14rem] flex-1"><label className="mb-1 block text-xs text-[#9A9585]">Who is it for? (only you see this)</label><input name="label" maxLength={80} className={input} placeholder="e.g. Rapper from Surulere" /></div>
        <div className="w-28"><label className="mb-1 block text-xs text-[#9A9585]">Valid for (days)</label><input name="days" inputMode="numeric" defaultValue="14" className={input} /></div>
        <button className={btn} type="submit">Create link</button>
      </form>
      {rows.length === 0 ? <Empty title="No invite links yet" hint="Create one, then send it to the artist on WhatsApp." /> : (
        <div className="space-y-3">
          {rows.map((r) => {
            const url = `${site}/artist/join/${r.token}`;
            const state = r.usedAt ? `Used by ${r.artist?.name ?? "an artist"} · ${fmtDateTime(r.usedAt)}` : r.expiresAt < new Date() ? "Expired" : `Open until ${fmtDateTime(r.expiresAt)}`;
            return (
              <article key={r.id} className={`${card} space-y-2 p-4`}>
                <p className="font-medium">{r.label} <span className="text-sm text-[#9A9585]">· {state}</span></p>
                {!r.usedAt && (
                  <div className="flex flex-wrap items-center gap-2">
                    <input readOnly value={url} className={`${input} min-w-[16rem] flex-1`} />
                    <a className={btnGhost} target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`Join Fish Guy Sounds and upload your music: ${url}`)}`}>Send on WhatsApp</a>
                    <form action={deleteInvite}><input type="hidden" name="id" value={r.id} /><button className={btnGhost} type="submit">Delete</button></form>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
