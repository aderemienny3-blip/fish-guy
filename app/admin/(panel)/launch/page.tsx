import Link from "next/link";
import { MANAGERS, requireAdmin } from "@/lib/admin/auth";
import { runChecks, type State } from "@/lib/launch-check";
import { Banner, PageHeader, btn, btnGhost, card, input, label } from "@/components/admin/ui";
import { testSms, testWhatsAppCode } from "./actions";

export const dynamic = "force-dynamic";

const DOT: Record<State, string> = { ok: "bg-emerald-500", warn: "bg-amber-400", fail: "bg-red-500" };
const WORD: Record<State, string> = { ok: "Ready", warn: "Should fix", fail: "Must fix" };

export default async function Launch({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireAdmin(MANAGERS);
  const q = await searchParams;
  const checks = await runChecks();
  const fail = checks.filter((c) => c.state === "fail").length;
  const warn = checks.filter((c) => c.state === "warn").length;
  const groups = [...new Set(checks.map((c) => c.group))];

  return (
    <>
      <PageHeader title="Launch check" subtitle={fail === 0 ? (warn === 0 ? "Everything this page can check is ready." : `Nothing is blocking you. ${warn} thing${warn === 1 ? "" : "s"} should still be fixed.`) : `${fail} thing${fail === 1 ? "" : "s"} must be fixed before real customers use the site, and ${warn} more should be.`}
        actions={<Link href="/admin/alerts" className={btnGhost}>Test email and order alerts</Link>} />
      {q.ok && <Banner kind="ok">{q.ok}</Banner>}
      {q.error && <Banner>{q.error}</Banner>}
      <p className="mb-4 text-xs text-[#9A9585]">This page only checks that things are set, never shows secret values. After you change a setting in Vercel, redeploy, then reload this page.</p>

      {groups.map((g) => (
        <section key={g} className={`${card} mb-4 p-4`}>
          <h2 className="mb-2 font-medium">{g}</h2>
          <ul className="space-y-2">
            {checks.filter((c) => c.group === g).map((c) => (
              <li key={c.label} className="flex gap-3 text-sm">
                <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${DOT[c.state]}`} aria-hidden="true" />
                <div>
                  <p><span className="sr-only">{WORD[c.state]}: </span>{c.label}{c.state !== "ok" && <span className="ml-2 text-xs text-[#9A9585]">{WORD[c.state]}</span>}</p>
                  {c.fix && <p className="text-xs text-[#9A9585]">{c.fix}</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section className={`${card} mb-4 p-4`}>
        <h2 className="mb-1 font-medium">Try the login codes</h2>
        <p className="mb-3 text-xs text-[#9A9585]">Type your own phone number. The page shows the exact answer from WhatsApp or Termii, so you can see what is wrong.</p>
        <div className="flex flex-wrap gap-4">
          <form action={testWhatsAppCode} className="flex items-end gap-2">
            <div><label className={label} htmlFor="p1">Phone</label><input id="p1" name="phone" className={input} inputMode="tel" placeholder="0801 234 5678" required /></div>
            <button className={btn}>Test WhatsApp code</button>
          </form>
          <form action={testSms} className="flex items-end gap-2">
            <div><label className={label} htmlFor="p2">Phone</label><input id="p2" name="phone" className={input} inputMode="tel" placeholder="0801 234 5678" required /></div>
            <button className={btn}>Test Termii SMS</button>
          </form>
        </div>
      </section>
    </>
  );
}
