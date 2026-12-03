import Link from "next/link";
import { db } from "@/lib/db";
import { claimInvite } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Join Fish Guy Sounds", robots: { index: false } };

export default async function JoinWithInvite({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ error?: string }> }) {
  const { token } = await params;
  const q = await searchParams;
  const invite = await db.artistInvite.findUnique({ where: { token }, select: { usedAt: true, expiresAt: true } });
  const ok = Boolean(invite && !invite.usedAt && invite.expiresAt > new Date());
  return (
    <main className="page-width utility-page account-page">
      <p className="eyebrow">FISH GUY SOUNDS FOR ARTISTS</p>
      <h1>{ok ? "You are invited" : "This link cannot be used"}</h1>
      {!ok ? (
        <p className="utility-intro">This invite link has already been used or has expired. Ask Fish Guy for a new one, or <Link href="/sounds/apply">apply here</Link>. Already joined? <Link href="/artist/login">Sign in</Link>.</p>
      ) : (
        <>
          <p className="utility-intro">Set up your artist profile. We will email you a 6-digit code to confirm it is your address, then you can upload your music.</p>
          {q.error && <p className="form-message is-error" role="alert">{q.error}</p>}
          <form action={claimInvite} className="account-card">
            <input type="hidden" name="token" value={token} />
            <label>Artist name<input name="name" required maxLength={80} autoComplete="nickname" /></label>
            <label>Your email<input name="email" type="email" required autoComplete="email" /></label>
            <label className="account-note"><input type="checkbox" name="rights" required /> I own my music, or have the rights to release it, and I accept the <Link href="/artist-terms" target="_blank">Artist terms</Link>.</label>
            <button className="button button-gold" type="submit">Create my profile and email me a code</button>
          </form>
        </>
      )}
    </main>
  );
}
