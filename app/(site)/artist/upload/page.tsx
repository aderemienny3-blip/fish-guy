import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getUploadArtists } from "@/lib/artist-upload";
import { GENRES } from "@/lib/music/data";
import { TrackSubmitForm } from "@/components/artist/track-submit-form";
import { setSync } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Upload a track | Fish Guy Sounds", robots: { index: false } };

export default async function ArtistUpload({ searchParams }: { searchParams: Promise<{ sent?: string; saved?: string; error?: string }> }) {
  const me = await getUploadArtists();
  if (!me) redirect("/artist/login");
  const q = await searchParams;
  const tracks = me.artists.length
    ? await db.track.findMany({ where: { artistId: { in: me.artists.map((a) => a.id) } }, orderBy: { createdAt: "desc" }, take: 50, select: { id: true, title: true, isPublished: true, submittedByArtist: true, syncAvailable: true, createdAt: true, artist: { select: { name: true } } } })
    : [];
  return (
    <main className="page-width utility-page account-page">
      <p className="eyebrow">FISH GUY SOUNDS FOR ARTISTS</p>
      <h1>Upload a track</h1>
      <p className="utility-intro">Send your music straight to us. We listen to it, check the details, then publish it. Nothing goes live until we approve it. <Link href="/artist">Back to dashboard</Link></p>
      {q.sent && <p className="form-message">Thank you. Your track is with us for review. You will see it below.</p>}
      {q.saved && <p className="form-message">Saved.</p>}
      {q.error && <p className="form-message is-error" role="alert">{q.error}</p>}

      {me.artists.length === 0 ? (
        <p className="utility-intro">We could not find an artist profile for {me.email}. Contact Fish Guy to connect yours.</p>
      ) : (
        <TrackSubmitForm artists={me.artists.map((a) => ({ id: a.id, name: a.name }))} genres={GENRES} />
      )}

      {tracks.length > 0 && (
        <section className="account-card" aria-label="Your tracks">
          <h2>Your tracks</h2>
          {tracks.map((t) => (
            <form key={t.id} action={setSync} className="account-note">
              <input type="hidden" name="id" value={t.id} />
              <strong>{t.title}</strong>{me.artists.length > 1 ? ` · ${t.artist.name}` : ""} ·{" "}
              {t.isPublished ? "Live" : t.submittedByArtist ? "Waiting for review" : "Draft with Fish Guy"}
              {" · "}
              <label><input type="checkbox" name="syncAvailable" defaultChecked={t.syncAvailable} /> Open to licensing requests</label>{" "}
              <button className="button button-outline" type="submit">Save</button>
            </form>
          ))}
        </section>
      )}
    </main>
  );
}
