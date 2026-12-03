import Link from "next/link";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "License music from Lagos artists | Fish Guy Sounds",
  description: "Use independent Nigerian hip-hop in your video, advert, film or event. Ask to license a track.",
  alternates: { canonical: "/sync" },
};

export default async function SyncHome() {
  const tracks = await db.track.findMany({ where: { isPublished: true, syncAvailable: true }, orderBy: { releasedAt: "desc" }, take: 60, select: { slug: true, title: true, genre: true, artist: { select: { name: true } } } });
  return (
    <main className="page-width utility-page">
      <p className="eyebrow">MUSIC LICENSING</p>
      <h1>License a track for your project</h1>
      <p className="utility-intro">Need original Nigerian hip-hop for a video, advert, film, show or event? Pick a track and tell us about your project. We contact the artist and come back to you with a price. Nothing is agreed until you and the artist both say yes.</p>
      {tracks.length === 0 ? (
        <p className="utility-intro">No tracks are open for licensing yet. Check back soon, or <Link href="/sounds">browse the music</Link>.</p>
      ) : (
        <ul className="account-card">
          {tracks.map((t) => (
            <li key={t.slug} className="account-note"><Link href={`/sync/${t.slug}`}><strong>{t.title}</strong></Link> · {t.artist.name} · {t.genre}</li>
          ))}
        </ul>
      )}
    </main>
  );
}
