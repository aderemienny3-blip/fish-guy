import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { SYNC_USES } from "@/lib/sync";
import { requestSync } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Request a licence | Fish Guy Sounds", robots: { index: false } };

export default async function SyncRequest({ params, searchParams }: { params: Promise<{ trackSlug: string }>; searchParams: Promise<{ thanks?: string; error?: string }> }) {
  const { trackSlug } = await params;
  const q = await searchParams;
  const track = await db.track.findFirst({ where: { slug: trackSlug, isPublished: true, syncAvailable: true }, select: { slug: true, title: true, genre: true, artist: { select: { name: true } } } });
  if (!track) notFound();
  const t = track!;
  return (
    <main className="page-width utility-page review-page">
      <p className="eyebrow">MUSIC LICENSING</p>
      <h1>License “{t.title}”</h1>
      <p className="utility-intro">{t.artist.name} · {t.genre}. Tell us about your project and we will reply by email with a price. <Link href="/sync">All licensable tracks</Link></p>
      {q.thanks && <p className="form-message">Thank you. We have your request and will email you.</p>}
      {q.error && <p className="form-message is-error" role="alert">{q.error}</p>}
      <form action={requestSync} className="review-form">
        <input type="hidden" name="slug" value={t.slug} />
        <label className="review-comment">Your name<input name="name" required maxLength={80} autoComplete="name" /></label>
        <label className="review-comment">Email<input name="email" type="email" required autoComplete="email" /></label>
        <label className="review-comment">Company or brand (optional)<input name="company" maxLength={100} /></label>
        <label className="review-comment">How will you use it?<select name="useType" required>{SYNC_USES.map((u) => <option key={u}>{u}</option>)}</select></label>
        <label className="review-comment">About the project<textarea name="details" required rows={4} maxLength={1500} placeholder="What is it, where will it appear, and which part of the song do you need?" /></label>
        <label className="review-comment">Where will it be shown? (optional)<input name="territory" maxLength={100} placeholder="For example: Nigeria, worldwide, online only" /></label>
        <label className="review-comment">For how long? (optional)<input name="duration" maxLength={100} placeholder="For example: 6 months, 1 year, forever" /></label>
        <label className="review-comment">Budget in naira (optional)<input name="budget" inputMode="decimal" /></label>
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: "-9999px", height: 0, width: 0, opacity: 0 }} />
        <button className="button button-gold" type="submit">Send request</button>
      </form>
    </main>
  );
}
