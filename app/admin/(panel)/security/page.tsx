import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin/auth";
import { groupKey, otpauthUrl } from "@/lib/admin/totp";
import { Banner, PageHeader, btn, btnGhost, card, input, label } from "@/components/admin/ui";
import { beginTwoStep, confirmTwoStep, disableTwoStep, resetStaffTwoStep } from "./actions";

export const dynamic = "force-dynamic";

export default async function SecurityPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const me = await requireAdmin();
  const q = await searchParams;
  const staff = me.role === "OWNER" ? await db.adminUser.findMany({ orderBy: [{ role: "asc" }, { name: "asc" }], select: { id: true, name: true, email: true, role: true, totpEnabledAt: true } }) : [];
  return (
    <>
      <PageHeader title="Two-step sign-in" subtitle="After your password, you also type a 6-digit code from an app on your phone. If someone learns your password, they still cannot get in." />
      {q.saved && <Banner kind="ok">Saved.</Banner>}
      {q.error && <Banner>{q.error}</Banner>}

      <section className={`${card} max-w-xl space-y-4 p-6`}>
        {me.totpEnabledAt ? (
          <>
            <p className="text-sm">Two-step sign-in is <strong>on</strong> for {me.email}.</p>
            <form action={disableTwoStep} className="space-y-3">
              <div><label className={label}>Current code, to turn it off</label><input name="code" inputMode="numeric" maxLength={6} pattern="\d{6}" required className={input} /></div>
              <button className={btnGhost} type="submit">Turn off</button>
            </form>
          </>
        ) : me.totpSecret ? (
          <>
            <p className="text-sm">1. Open an authenticator app (Google Authenticator, Microsoft Authenticator, Authy or 1Password). 2. Add an account and choose &quot;enter a setup key&quot;. 3. Type this key, then enter the 6-digit code the app shows.</p>
            <p className="rounded-md bg-black/40 p-3 font-mono text-lg tracking-widest text-[#D4AF37]">{groupKey(me.totpSecret)}</p>
            <p className="text-xs text-[#9A9585]">Account name: {me.email}. On a phone, you can also <a className="underline" href={otpauthUrl(me.email, me.totpSecret)}>tap here to add it automatically</a>. Keep this key private.</p>
            <form action={confirmTwoStep} className="space-y-3">
              <div><label className={label}>6-digit code from the app</label><input name="code" inputMode="numeric" maxLength={6} pattern="\d{6}" required className={input} /></div>
              <button className={btn} type="submit">Turn on</button>
            </form>
          </>
        ) : (
          <>
            <p className="text-sm">Two-step sign-in is <strong>off</strong>. Owners and managers can approve payouts and change prices, so turn it on for those accounts first.</p>
            <form action={beginTwoStep}><button className={btn} type="submit">Set it up</button></form>
          </>
        )}
      </section>

      {me.role === "OWNER" && (
        <section className={`${card} mt-6 max-w-xl divide-y divide-white/5`}>
          <p className="p-4 text-sm font-medium">Your team</p>
          {staff.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
              <span>{u.name} <span className="text-xs text-[#9A9585]">· {u.role.toLowerCase()} · {u.email}</span></span>
              <span className="flex items-center gap-2">
                <span className={u.totpEnabledAt ? "text-emerald-400" : "text-[#9A9585]"}>{u.totpEnabledAt ? "On" : "Off"}</span>
                {u.totpEnabledAt && u.id !== me.id && (
                  <form action={resetStaffTwoStep}><input type="hidden" name="id" value={u.id} /><button className={btnGhost} type="submit">Reset (lost phone)</button></form>
                )}
              </span>
            </div>
          ))}
        </section>
      )}
    </>
  );
}
