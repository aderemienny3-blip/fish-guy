import Link from "next/link";
import { db } from "@/lib/db";
import { MANAGERS, requireAdmin } from "@/lib/admin/auth";
import { getSettings } from "@/lib/admin/settings";
import { koboToInput } from "@/lib/admin/format";
import { PAID_STATUSES } from "@/lib/admin/orders";
import { formatNaira } from "@/lib/money";
import { Banner, Empty, PageHeader, btn, btnGhost, card, input, label } from "@/components/admin/ui";
import { markRewardsPaid, saveReward } from "./actions";

export const dynamic = "force-dynamic";

export default async function Rewards({ searchParams }: { searchParams: Promise<{ saved?: string; paid?: string; error?: string }> }) {
  await requireAdmin(MANAGERS);
  const q = await searchParams;
  const settings = await getSettings();
  const [links, byCode, rewards] = await Promise.all([
    db.trackedLink.findMany({ where: { kind: "ARTIST", artistId: { not: null } }, select: { code: true, artistId: true } }),
    db.order.groupBy({ by: ["refCode"], where: { refCode: { startsWith: "a-" }, status: { in: PAID_STATUSES } }, _count: { _all: true } }),
    db.artistReward.groupBy({ by: ["artistId", "paidAt"], _sum: { amountKobo: true }, _count: { _all: true } }),
  ]);
  const artists = await db.artist.findMany({ where: { id: { in: [...new Set(links.map((l) => l.artistId!))] } }, select: { id: true, name: true, bankName: true, accountNumber: true, accountName: true } });
  const orderCount = new Map(byCode.map((r) => [r.refCode, r._count._all]));
  const rows = artists.map((a) => {
    const code = links.find((l) => l.artistId === a.id)!.code;
    const mine = rewards.filter((r) => r.artistId === a.id);
    const owed = mine.filter((r) => !r.paidAt).reduce((s, r) => s + (r._sum.amountKobo ?? 0), 0);
    const paid = mine.filter((r) => r.paidAt).reduce((s, r) => s + (r._sum.amountKobo ?? 0), 0);
    return { ...a, orders: orderCount.get(code) ?? 0, owed, paid };
  }).filter((r) => r.orders > 0 || r.owed > 0 || r.paid > 0).sort((a, b) => b.owed - a.owed || b.orders - a.orders);

  return (
    <>
      <PageHeader title="Artist rewards" subtitle="Artists share their own link. When a food order that came through it is delivered, they earn a fixed reward. You pay it by bank transfer, then mark it paid here."
        actions={<Link href="/admin/music" className={btnGhost}>Back to music</Link>} />
      {q.saved && <Banner kind="ok">Saved.</Banner>}
      {q.paid && <Banner kind="ok">Marked {q.paid} reward{q.paid === "1" ? "" : "s"} as paid.</Banner>}
      {q.error && <Banner>{q.error}</Banner>}

      <form action={saveReward} className={`${card} mb-6 flex flex-wrap items-end gap-3 p-5`}>
        <div className="min-w-48">
          <label className={label} htmlFor="amount">Reward per delivered food order (₦)</label>
          <input id="amount" name="amount" className={input} defaultValue={koboToInput(settings.artistRewardKobo)} inputMode="decimal" />
        </div>
        <button className={btn}>Save</button>
        <p className="w-full text-xs text-[#9A9585]">{settings.artistRewardKobo > 0 ? `Rewards are on: ${formatNaira(settings.artistRewardKobo)} per order.` : "Rewards are off (₦0). Set an amount to switch them on. It applies to orders delivered from then on."} An artist never earns on their own order (same email as their account).</p>
      </form>

      {rows.length === 0 ? <Empty title="Nothing yet" hint="When food orders come in through an artist's link, they are listed here." /> : (
        <div className="space-y-3">
          {rows.map((r) => (
            <div key={r.id} className={`${card} flex flex-wrap items-center justify-between gap-3 p-4`}>
              <div>
                <p className="font-medium">{r.name}</p>
                <p className="text-xs text-[#9A9585]">{r.orders} paid food order{r.orders === 1 ? "" : "s"} via link · owed {formatNaira(r.owed)} · paid {formatNaira(r.paid)}</p>
                <p className="text-xs text-[#9A9585]">{r.accountNumber ? `${r.bankName ?? "Bank"} · ${r.accountNumber} · ${r.accountName ?? ""}` : "No bank details yet. Ask the artist to add them on their dashboard."}</p>
              </div>
              {r.owed > 0 && (
                <form action={markRewardsPaid}>
                  <input type="hidden" name="artistId" value={r.id} />
                  <button className={btn}>Mark {formatNaira(r.owed)} paid</button>
                </form>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
